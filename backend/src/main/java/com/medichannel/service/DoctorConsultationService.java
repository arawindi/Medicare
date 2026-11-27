package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DoctorConsultationService {

    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final ConsultationRepository consultationRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AuditLogRepository auditLogRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private Doctor verifySessionDoctor(Long userId, Session session) {
        Doctor doctor = doctorRepository.findByUserId(userId)
                .orElseThrow(() -> new AccessDeniedException("Doctor profile not found"));
        if (!doctor.getId().equals(session.getDoctorId())) {
            throw new AccessDeniedException("You do not own this session");
        }
        return doctor;
    }

    @Transactional
    public Map<String, Object> callNextPatient(Long userId, Long sessionId) {
        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        verifySessionDoctor(userId, session);

        if (session.getStatus() == SessionStatus.CANCELLED || session.getStatus() == SessionStatus.COMPLETED) {
            throw new BusinessRuleException("Cannot advance queue on a closed session");
        }
        session.setStatus(SessionStatus.IN_PROGRESS);

        List<Appointment> list = appointmentRepository.findBySessionIdOrderByAppointmentNumberAsc(sessionId);
        Appointment next = list.stream()
                .filter(a -> a.getAppointmentNumber() > session.getNowServing())
                .filter(a -> a.getStatus() == AppointmentStatus.ARRIVED || a.getStatus() == AppointmentStatus.BOOKED)
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException("No waiting patients left in this session"));

        next.setStatus(AppointmentStatus.IN_CONSULTATION);
        session.setNowServing(next.getAppointmentNumber());
        appointmentRepository.save(next);
        sessionRepository.save(session);

        // RT-01: Broadcast live queue update
        messagingTemplate.convertAndSend(
                "/topic/sessions/" + sessionId + "/queue",
                Map.of("sessionId", sessionId, "nowServing", session.getNowServing())
        );

        // RT-04: Notify the called patient (and consultation started if ONLINE)
        String calledUserId = String.valueOf(next.getPatient().getUser().getId());
        messagingTemplate.convertAndSendToUser(
                calledUserId,
                "/queue/notifications",
                Map.of(
                        "type", next.getSession().getSessionType() == SessionType.ONLINE
                                ? "CONSULTATION_STARTED" : "CALLED",
                        "appointmentId", next.getId(),
                        "appointmentNumber", next.getAppointmentNumber(),
                        "message", "It is your turn now (Number " + next.getAppointmentNumber() + ")"
                )
        );

        // RT-04: Notify patient who is 3 numbers away
        int threeAwayNumber = session.getNowServing() + 3;
        appointmentRepository.findBySessionIdAndAppointmentNumber(sessionId, threeAwayNumber)
                .filter(a -> a.getStatus() != AppointmentStatus.CANCELLED)
                .ifPresent(upcoming -> messagingTemplate.convertAndSendToUser(
                        String.valueOf(upcoming.getPatient().getUser().getId()),
                        "/queue/notifications",
                        Map.of(
                                "type", "THREE_NUMBERS_AWAY",
                                "appointmentId", upcoming.getId(),
                                "appointmentNumber", upcoming.getAppointmentNumber(),
                                "message", "You are 3 numbers away (Now serving: " + session.getNowServing() + ")"
                        )
                ));

        return Map.of(
                "sessionId", sessionId,
                "nowServing", session.getNowServing(),
                "activeAppointmentId", next.getId()
        );
    }

    @Transactional
    public void saveConsultationAndComplete(
            Long userId, Long appointmentId, String diagnosis, String advice, String prescription) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        verifySessionDoctor(userId, appointment.getSession());

        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElse(Consultation.builder().appointment(appointment).build());
        consultation.setDiagnosis(diagnosis);
        consultation.setAdvice(advice);
        consultation.setPrescription(prescription);
        consultation.setCompletedAt(Instant.now());
        consultationRepository.save(consultation);

        // BR-08 & BR-09: Mark completed so online chat becomes read-only
        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointmentRepository.save(appointment);
    }

    @Transactional
    public Map<String, Object> getConsultationRecord(Long userId, Long appointmentId, String clientIp) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));

        boolean isPatient = appointment.getPatient().getUser().getId().equals(userId);
        Doctor doctor = doctorRepository.findById(appointment.getSession().getDoctorId()).orElse(null);
        boolean isDoctor = doctor != null && doctor.getUser().getId().equals(userId);

        // Privacy rule: ADMIN and MANAGER are strictly blocked
        if (!isPatient && !isDoctor) {
            throw new AccessDeniedException("Medical records are restricted to the patient and treating doctor");
        }

        // Audit every opening of a consultation record (zero medical data)
        auditLogRepository.save(AuditLog.builder()
                .userId(userId)
                .action("OPEN_CONSULTATION")
                .targetInfo("appointmentId=" + appointmentId)
                .ipAddress(clientIp)
                .createdAt(Instant.now())
                .build());

        Consultation c = consultationRepository.findByAppointmentId(appointmentId).orElse(null);
        return Map.of(
                "appointmentId", appointmentId,
                "status", appointment.getStatus().name(),
                "reasonForVisit", appointment.getReasonForVisit(),
                "diagnosis", c != null && c.getDiagnosis() != null ? c.getDiagnosis() : "",
                "advice", c != null && c.getAdvice() != null ? c.getAdvice() : "",
                "prescription", c != null && c.getPrescription() != null ? c.getPrescription() : ""
        );
    }

    @Transactional
    public Map<String, Object> sendChatMessage(Long userId, String role, Long appointmentId, String content) {
        if (content == null || content.isBlank() || content.length() > 1000) {
            throw new BusinessRuleException("Chat message must be between 1 and 1000 characters");
        }

        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));

        // BR-09: Chat room is writable only while appointment is IN_CONSULTATION
        if (appointment.getStatus() != AppointmentStatus.IN_CONSULTATION) {
            throw new BusinessRuleException("Consultation room is closed or read-only");
        }

        boolean isPatient = appointment.getPatient().getUser().getId().equals(userId);
        Doctor doctor = doctorRepository.findById(appointment.getSession().getDoctorId()).orElse(null);
        boolean isDoctor = doctor != null && doctor.getUser().getId().equals(userId);
        if (!isPatient && !isDoctor) {
            throw new AccessDeniedException("Not authorized in this consultation room");
        }

        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .appointment(appointment)
                .senderUserId(userId)
                .senderRole(role)
                .content(content.trim())
                .sentAt(Instant.now())
                .build());

        Map<String, Object> payload = Map.of(
                "id", saved.getId(),
                "appointmentId", appointmentId,
                "senderUserId", userId,
                "senderRole", role,
                "content", saved.getContent(),
                "sentAt", saved.getSentAt().toString()
        );

        messagingTemplate.convertAndSend("/topic/consultations/" + appointmentId, payload);
        return payload;
    }
}
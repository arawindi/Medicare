package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DoctorConsultationService {
    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final ConsultationRepository consultationRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public Map<String, Object> callNextPatient(Long userId, Long sessionId) {
        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        Doctor doctor = verifySessionDoctor(userId, session);
        if (session.getStatus() == SessionStatus.CANCELLED || session.getStatus() == SessionStatus.COMPLETED
                || session.getStatus() == SessionStatus.SCHEDULED) {
            throw new ConflictException("Start the session before calling a patient");
        }

        List<Appointment> candidates = appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(sessionId);
        if (candidates.stream().anyMatch(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION)) {
            throw new ConflictException("Finish the active consultation before calling the next patient");
        }
        Appointment next = candidates.stream()
                .filter(a -> a.getAppointmentNumber() > session.getNowServing())
                .filter(a -> session.getSessionType() == SessionType.ONLINE
                        ? a.getStatus() == AppointmentStatus.BOOKED
                        : a.getStatus() == AppointmentStatus.ARRIVED)
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException("No waiting patients left in this session"));

        next.setStatus(AppointmentStatus.IN_CONSULTATION);
        session.setStatus(SessionStatus.IN_PROGRESS);
        session.setNowServing(next.getAppointmentNumber());
        appointmentRepository.save(next);
        sessionRepository.save(session);

        if (session.getSessionType() == SessionType.ONLINE) {
            Consultation consultation = consultationRepository.findByAppointment_Id(next.getId())
                    .orElseGet(() -> Consultation.builder().appointment(next).doctor(doctor).build());
            consultation.setStartedAt(Instant.now());
            consultation.setEndedAt(null);
            consultationRepository.save(consultation);
            messagingTemplate.convertAndSend("/topic/consultations/" + next.getId(), Map.of("type", "STARTED"));
        }

        publishQueue(session);
        String notificationType = session.getSessionType() == SessionType.ONLINE ? "CONSULTATION_STARTED" : "CALLED";
        notificationService.notifyUser(next.getPatient().getId(), notificationType, sessionId, next.getId(),
                "It is your turn now (number " + next.getAppointmentNumber() + ").");

        short threeAwayNumber = (short) (session.getNowServing() + 3);
        appointmentRepository.findBySession_IdAndAppointmentNumber(sessionId, threeAwayNumber)
                .filter(a -> a.getStatus() == AppointmentStatus.BOOKED || a.getStatus() == AppointmentStatus.ARRIVED)
                .ifPresent(a -> notificationService.notifyUser(a.getPatient().getId(), "THREE_AWAY", sessionId, a.getId(),
                        "You are three numbers away. Now serving number " + session.getNowServing() + "."));

        return Map.of("sessionId", sessionId, "nowServing", session.getNowServing(), "activeAppointmentId", next.getId());
    }

    @Transactional
    public void markNoShow(Long userId, Long appointmentId) {
        Appointment found = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        Session session = sessionRepository.findByIdForUpdate(found.getSession().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        Appointment appointment = appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        verifySessionDoctor(userId, session);
        if (appointment.getStatus() != AppointmentStatus.BOOKED && appointment.getStatus() != AppointmentStatus.ARRIVED) {
            throw new ConflictException("Only a waiting appointment can be marked NO_SHOW");
        }
        appointment.setStatus(AppointmentStatus.NO_SHOW);
        appointmentRepository.save(appointment);
        // Do not jump the queue counter: lower-numbered waiting patients still need to be called.
        publishQueue(session);
    }

    @Transactional
    public void completeAppointment(Long userId, Long appointmentId, String diagnosis, String advice, String prescription) {
        Appointment appointment = appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        Session session = appointment.getSession();
        Doctor doctor = verifySessionDoctor(userId, session);
        if (appointment.getStatus() != AppointmentStatus.IN_CONSULTATION) {
            throw new ConflictException("Only the active consultation can be completed");
        }
        if (session.getSessionType() == SessionType.ONLINE) {
            if (diagnosis == null || diagnosis.isBlank() || advice == null || advice.isBlank() || prescription == null || prescription.isBlank()) {
                throw new BusinessRuleException("Diagnosis, advice and prescription are required for an online consultation");
            }
            Consultation consultation = consultationRepository.findByAppointment_Id(appointmentId)
                    .orElseThrow(() -> new ConflictException("Online consultation has not been started"));
            consultation.setDiagnosis(diagnosis.trim());
            consultation.setAdvice(advice.trim());
            consultation.setPrescription(prescription.trim());
            consultation.setEndedAt(Instant.now());
            consultationRepository.save(consultation);
            messagingTemplate.convertAndSend("/topic/consultations/" + appointmentId, Map.of("type", "ENDED"));
        }
        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointmentRepository.save(appointment);
        publishQueue(session);
    }

    @Transactional
    public Map<String, Object> getConsultation(Long userId, Long appointmentId, String ipAddress) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found"));
        verifyConsultationParticipant(userId, appointment);
        if (appointment.getSession().getSessionType() != SessionType.ONLINE) {
            throw new ResourceNotFoundException("Online consultation not found");
        }
        Consultation consultation = consultationRepository.findByAppointment_Id(appointmentId).orElse(null);
        String status = appointment.getStatus() == AppointmentStatus.CANCELLED || appointment.getStatus() == AppointmentStatus.COMPLETED
                || appointment.getStatus() == AppointmentStatus.NO_SHOW
                || (consultation != null && consultation.getEndedAt() != null) ? "ENDED"
                : consultation == null || consultation.getStartedAt() == null ? "WAITING" : "ACTIVE";
        List<Map<String, Object>> messages = consultation == null ? List.of()
                : chatMessageRepository.findByConsultation_Appointment_IdOrderBySentAtAsc(appointmentId).stream().map(m -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", m.getId());
                    row.put("senderId", m.getSender().getId());
                    row.put("senderRole", m.getSender().getRole() == Role.DOCTOR ? "DOCTOR" : "PATIENT");
                    row.put("text", m.getContent());
                    row.put("sentAt", m.getSentAt() == null ? null : m.getSentAt().toString());
                    return row;
                }).toList();
        auditLogService.record(userId, "OPEN_CONSULTATION", "APPOINTMENT", String.valueOf(appointmentId), ipAddress);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("appointmentId", appointmentId);
        result.put("status", status);
        result.put("doctor", Map.of("id", appointment.getSession().getDoctor().getId(),
                "fullName", appointment.getSession().getDoctor().getUser().getFullName(),
                "specialisationId", appointment.getSession().getDoctor().getSpecialisationId()));
        result.put("messages", messages);
        if (consultation != null && consultation.getEndedAt() != null) {
            Map<String, Object> summary = new LinkedHashMap<>();
            summary.put("diagnosis", consultation.getDiagnosis());
            summary.put("advice", consultation.getAdvice());
            summary.put("prescription", consultation.getPrescription());
            result.put("summary", summary);
        } else {
            result.put("summary", null);
        }
        return result;
    }


    @Transactional
    public Map<String, Object> getDoctorConsultation(Long userId, Long appointmentId, String ipAddress) {
        Map<String, Object> base = getConsultation(userId, appointmentId, ipAddress);
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation not found"));
        Consultation consultation = consultationRepository.findByAppointment_Id(appointmentId).orElse(null);
        Map<String, Object> summary = null;
        if (consultation != null && consultation.getEndedAt() != null) {
            List<Map<String, String>> prescription = List.of();
            String prescriptionJson = consultation.getPrescription();
            if (prescriptionJson != null && !prescriptionJson.isBlank()) {
                try {
                    prescription = new com.fasterxml.jackson.databind.ObjectMapper().readValue(prescriptionJson,
                            new com.fasterxml.jackson.core.type.TypeReference<List<Map<String, String>>>() {});
                } catch (Exception ignored) {
                    prescription = List.of();
                }
            }
            summary = new LinkedHashMap<>();
            summary.put("diagnosis", consultation.getDiagnosis());
            summary.put("advice", consultation.getAdvice());
            summary.put("prescription", prescription);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("appointmentId", appointmentId);
        result.put("sessionId", appointment.getSession().getId());
        result.put("patientName", appointment.getPatient().getUser().getFullName());
        result.put("ended", "ENDED".equals(base.get("status")));
        result.put("messages", base.get("messages"));
        result.put("summary", summary);
        return result;
    }

    @Transactional
    public Map<String, Object> sendChatMessage(Long userId, Long appointmentId, String content) {
        if (content == null || content.isBlank() || content.trim().length() > 1000) {
            throw new BusinessRuleException("Chat message must contain 1 to 1000 characters");
        }
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        verifyConsultationParticipant(userId, appointment);
        if (appointment.getSession().getSessionType() != SessionType.ONLINE || appointment.getStatus() != AppointmentStatus.IN_CONSULTATION) {
            throw new ConflictException("Consultation chat is not active");
        }
        Consultation consultation = consultationRepository.findByAppointment_Id(appointmentId)
                .filter(c -> c.getStartedAt() != null && c.getEndedAt() == null)
                .orElseThrow(() -> new ConflictException("Consultation chat is not active"));
        User sender = appointment.getPatient().getUser().getId().equals(userId)
                ? appointment.getPatient().getUser() : appointment.getSession().getDoctor().getUser();
        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .consultation(consultation).sender(sender).content(content.trim()).build());
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("id", saved.getId());
        message.put("senderId", userId);
        message.put("senderRole", sender.getRole() == Role.DOCTOR ? "DOCTOR" : "PATIENT");
        message.put("text", saved.getContent());
        message.put("sentAt", Instant.now().toString());
        messagingTemplate.convertAndSend("/topic/consultations/" + appointmentId, Map.of("type", "MESSAGE", "message", message));
        return message;
    }

    @Transactional(readOnly = true)
    public void sendTyping(Long userId, Long appointmentId, boolean typing) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        verifyConsultationParticipant(userId, appointment);
        if (appointment.getSession().getSessionType() != SessionType.ONLINE || appointment.getStatus() != AppointmentStatus.IN_CONSULTATION) {
            throw new AccessDeniedException("Consultation chat is not active");
        }
        Role role = appointment.getPatient().getUser().getId().equals(userId) ? Role.CUSTOMER : Role.DOCTOR;
        messagingTemplate.convertAndSend("/topic/consultations/" + appointmentId,
                Map.of("type", "TYPING", "senderRole", role == Role.DOCTOR ? "DOCTOR" : "PATIENT", "typing", typing));
    }

    private Doctor verifySessionDoctor(Long userId, Session session) {
        Doctor doctor = doctorRepository.findByUser_Id(userId)
                .orElseThrow(() -> new AccessDeniedException("Doctor profile not found"));
        if (!doctor.getId().equals(session.getDoctor().getId())) throw new AccessDeniedException("You do not own this session");
        return doctor;
    }

    private void verifyConsultationParticipant(Long userId, Appointment appointment) {
        boolean patient = appointment.getPatient().getId().equals(userId);
        boolean doctor = appointment.getSession().getDoctor().getUser().getId().equals(userId);
        if (!patient && !doctor) throw new AccessDeniedException("Medical data is only available to the patient and treating doctor");
    }

    private void publishQueue(Session session) {
        messagingTemplate.convertAndSend("/topic/sessions/" + session.getId() + "/queue",
                Map.of("sessionId", session.getId(), "nowServing", session.getNowServing(), "status", session.getStatus().name()));
    }
}

package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.AppointmentRepository;
import com.medichannel.repository.PatientRepository;
import com.medichannel.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public Map<String, Object> bookAppointment(Long userId, Long sessionId, String reasonForVisit) {
        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (session.getStatus() == SessionStatus.CANCELLED || session.getStatus() == SessionStatus.COMPLETED) {
            throw new BusinessRuleException("Session is not available for booking");
        }

        ZonedDateTime now = ZonedDateTime.now(COLOMBO);
        ZonedDateTime sessionStart = ZonedDateTime.of(session.getSessionDate(), session.getStartTime(), COLOMBO);
        long cutoffMinutes = session.getSessionType() == SessionType.PHYSICAL ? 60 : 30;

        if (!now.isBefore(sessionStart.minusMinutes(cutoffMinutes))) {
            throw new BusinessRuleException("Booking cutoff time has passed for this session");
        }

        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found"));

        boolean hasActiveBooking = appointmentRepository.existsBySessionIdAndPatientIdAndStatusNot(
                session.getId(), patient.getId(), AppointmentStatus.CANCELLED);
        if (hasActiveBooking) {
            throw new ConflictException("You already have an active appointment in this session");
        }

        int nextNumber = appointmentRepository.findMaxAppointmentNumberBySessionId(session.getId()).orElse(0) + 1;
        if (nextNumber > session.getMaxPatients()) {
            throw new ConflictException("No appointment numbers left in this session");
        }

        long offsetMinutes = ((long) (nextNumber - 1) * session.getMinutesPerPatient()) + session.getDelayMinutes();
        LocalTime estimatedTime = session.getStartTime().plusMinutes(offsetMinutes);

        Appointment appointment = Appointment.builder()
                .bookingReference("MC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .session(session)
                .patient(patient)
                .appointmentNumber(nextNumber)
                .estimatedTime(estimatedTime)
                .reasonForVisit(reasonForVisit.trim())
                .status(AppointmentStatus.BOOKED)
                .paymentStatus(PaymentStatus.PENDING)
                .build();

        Appointment saved = appointmentRepository.save(appointment);

        int numbersLeft = Math.max(0, session.getMaxPatients() - nextNumber);
        messagingTemplate.convertAndSend(
                "/topic/sessions/" + session.getId() + "/availability",
                Map.of("sessionId", session.getId(), "numbersLeft", numbersLeft)
        );

        return Map.of(
                "id", saved.getId(),
                "bookingReference", saved.getBookingReference(),
                "sessionId", session.getId(),
                "sessionType", session.getSessionType().name(),
                "roomId", session.getRoomId() != null ? session.getRoomId() : "",
                "appointmentNumber", saved.getAppointmentNumber(),
                "estimatedTime", saved.getEstimatedTime().toString(),
                "status", saved.getStatus().name(),
                "paymentStatus", saved.getPaymentStatus().name()
        );
    }

    @Transactional(readOnly = true)
    public List> getMyAppointments(Long userId) {
        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found"));

        return appointmentRepository.findByPatientIdOrderByIdDesc(patient.getId()).stream()
                .map(a -> {
                    Session s = a.getSession();
                    int patientsAhead = Math.max(0, a.getAppointmentNumber() - s.getNowServing() - 1);
                    return Map.<String, Object>of(
                            "id", a.getId(),
                            "bookingReference", a.getBookingReference(),
                            "sessionId", s.getId(),
                            "sessionDate", s.getSessionDate().toString(),
                            "startTime", s.getStartTime().toString(),
                            "sessionType", s.getSessionType().name(),
                            "sessionStatus", s.getStatus().name(),
                            "nowServing", s.getNowServing(),
                            "patientsBeforeMe", patientsAhead,
                            "appointmentNumber", a.getAppointmentNumber(),
                            "estimatedTime", a.getEstimatedTime().toString(),
                            "status", a.getStatus().name(),
                            "paymentStatus", a.getPaymentStatus().name()
                    );
                })
                .toList();
    }

    @Transactional
    public void cancelAppointment(Long userId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));

        if (!appointment.getPatient().getUser().getId().equals(userId)) {
            throw new AccessDeniedException("Cannot cancel another patient's appointment");
        }
        if (appointment.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessRuleException("Paid appointments cannot be cancelled by patient");
        }
        if (appointment.getStatus() != AppointmentStatus.BOOKED) {
            throw new BusinessRuleException("Only BOOKED appointments can be cancelled");
        }

        Session session = appointment.getSession();
        ZonedDateTime now = ZonedDateTime.now(COLOMBO);
        ZonedDateTime sessionStart = ZonedDateTime.of(session.getSessionDate(), session.getStartTime(), COLOMBO);

        if (!now.isBefore(sessionStart.minusHours(3))) {
            throw new BusinessRuleException("Appointments can only be cancelled at least 3 hours before the session");
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.save(appointment);
    }
}
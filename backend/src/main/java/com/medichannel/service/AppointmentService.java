package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.AppointmentRepository;
import com.medichannel.repository.PatientRepository;
import com.medichannel.repository.RoomRepository;
import com.medichannel.repository.SessionRepository;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.HmacHashService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AppointmentService {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private static final List<AppointmentStatus> ACTIVE_STATUSES = List.of(
            AppointmentStatus.BOOKED, AppointmentStatus.ARRIVED, AppointmentStatus.IN_CONSULTATION);
    private static final String WALK_IN_REASON_PLACEHOLDER = "Walk-in reception booking; reason not recorded by reception";

    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final HmacHashService hmacHashService;
    private final SimpMessagingTemplate messagingTemplate;
    private final RoomRepository roomRepository;
    private final JdbcTemplate jdbcTemplate;

    @Transactional
    public Map<String, Object> bookAppointment(Long userId, Long sessionId, String reasonForVisit) {
        if (reasonForVisit == null || reasonForVisit.trim().length() < 5 || reasonForVisit.trim().length() > 500) {
            throw new BusinessRuleException("Reason for visit must be between 5 and 500 characters");
        }
        Patient patient = patientRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found"));
        return allocateAppointment(patient, sessionId, reasonForVisit.trim(), null, false);
    }

    /**
     * Reception may create a same-day PHYSICAL booking for an existing registered customer.
     * The patient's name, NIC and phone are checked against the encrypted account; reception
     * never reads or records the medical reason for the visit.
     */
    @Transactional
    public Map<String, Object> bookWalkIn(Long managerUserId, Long sessionId,
                                         String fullName, String phone, String nic) {
        String normalizedNic = nic == null ? "" : nic.trim().toUpperCase(Locale.ROOT);
        String normalizedPhone = phone == null ? "" : phone.trim();
        if (!normalizedNic.matches("(?:[0-9]{9}[VX]|[0-9]{12})")) {
            throw new BusinessRuleException("Enter a valid Sri Lankan NIC");
        }
        if (!normalizedPhone.matches("07[0-9]{8}")) {
            throw new BusinessRuleException("Enter a valid mobile number in the format 07XXXXXXXX");
        }
        if (fullName == null || fullName.trim().length() < 3 || fullName.trim().length() > 100) {
            throw new BusinessRuleException("Enter the patient's full name");
        }

        Patient patient = patientRepository.findByUser_NicHash(hmacHashService.hash(normalizedNic))
                .orElseThrow(() -> new ResourceNotFoundException("No registered customer matches these details. Ask the patient to register first."));
        User patientUser = patient.getUser();
        if (!patientUser.isActive() || patientUser.getRole() != Role.CUSTOMER) {
            throw new BusinessRuleException("This patient account is not available for booking");
        }
        if (!normaliseName(patientUser.getFullName()).equals(normaliseName(fullName))
                || !Objects.equals(patientUser.getPhone(), normalizedPhone)) {
            throw new BusinessRuleException("The name, NIC and phone number do not match the registered patient account");
        }
        User manager = userRepository.findById(managerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Manager account not found"));
        if (manager.getRole() != Role.MANAGER || !manager.isActive()) {
            throw new AccessDeniedException("An active manager account is required");
        }

        Map<String, Object> booking = allocateAppointment(patient, sessionId, WALK_IN_REASON_PLACEHOLDER, manager, true);
        Session session = sessionRepository.findById((Long) booking.get("sessionId"))
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", booking.get("id"));
        response.put("reference", booking.get("bookingReference"));
        response.put("number", booking.get("appointmentNumber"));
        response.put("estimatedTime", booking.get("estimatedTime"));
        response.put("doctorName", session.getDoctor().getUser().getFullName());
        response.put("roomName", roomLabel(session));
        response.put("startTime", session.getStartTime().toString());
        response.put("patientName", patientUser.getFullName());
        return response;
    }

    private Map<String, Object> allocateAppointment(Patient patient, Long sessionId, String reason,
                                                    User bookedBy, boolean walkIn) {
        // Lock the parent session before checking capacity and incrementing its permanent counter.
        // This serialises concurrent bookings, including attempts for the final available number.
        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        if (session.getStatus() == SessionStatus.CANCELLED || session.getStatus() == SessionStatus.COMPLETED
                || session.getStatus() == SessionStatus.IN_PROGRESS) {
            throw new ConflictException("This session is not open for booking");
        }
        if (walkIn && (session.getSessionType() != SessionType.PHYSICAL
                || !session.getSessionDate().equals(LocalDate.now(COLOMBO)))) {
            throw new BusinessRuleException("Reception walk-in bookings are available only for today's physical sessions");
        }

        Instant now = Instant.now();
        long cutoffMinutes = session.getSessionType() == SessionType.PHYSICAL ? 60 : 30;
        Instant cutoff = session.getStartsAt().minusSeconds(cutoffMinutes * 60);
        if (!now.isBefore(cutoff)) throw new ConflictException("Booking is closed for this session");

        if (appointmentRepository.existsActiveForPatientSession(sessionId, patient.getId(), ACTIVE_STATUSES)) {
            throw new ConflictException("This patient already has an active appointment in this session");
        }

        int nextNumber = session.getLastAppointmentNumber() + 1;
        if (nextNumber > session.getMaxPatients()) {
            throw new ConflictException("No appointment numbers left in this session");
        }
        session.setLastAppointmentNumber((short) nextNumber);
        sessionRepository.save(session);

        Appointment appointment = Appointment.builder()
                .session(session)
                .patient(patient)
                .appointmentNumber((short) nextNumber)
                .bookingReference(UUID.randomUUID())
                .reasonForVisit(reason)
                .bookedBy(bookedBy)
                .status(AppointmentStatus.BOOKED)
                .paymentStatus(PaymentStatus.PENDING)
                .build();
        try {
            Appointment saved = appointmentRepository.saveAndFlush(appointment);
            publishAvailability(session);
            return bookingResponse(saved);
        } catch (DataIntegrityViolationException ex) {
            // The DB unique and partial indexes are the final guards; the transaction rolls back
            // the counter increment if an insert is rejected.
            throw new ConflictException("This appointment could not be booked because the session capacity or active-booking rule was reached");
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyAppointments(Long userId) {
        Patient patient = patientRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found"));
        return appointmentRepository.findByPatient_IdOrderByCreatedAtDesc(patient.getId()).stream()
                .map(this::appointmentListResponse).toList();
    }

    @Transactional
    public void cancelAppointment(Long userId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        if (!appointment.getPatient().getId().equals(userId)) {
            throw new AccessDeniedException("Cannot cancel another patient's appointment");
        }
        if (appointment.getPaymentStatus() == PaymentStatus.PAID) throw new ConflictException("Paid appointments cannot be cancelled by the patient");
        if (appointment.getStatus() != AppointmentStatus.BOOKED) throw new ConflictException("Only BOOKED appointments can be cancelled");
        if (!Instant.now().isBefore(appointment.getSession().getStartsAt().minusSeconds(3 * 60 * 60))) {
            throw new ConflictException("Appointments can only be cancelled at least 3 hours before the session");
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setCancelledAt(Instant.now());
        appointmentRepository.save(appointment);
        publishAvailability(appointment.getSession());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAppointmentForDoctorView(Appointment a) {
        return appointmentListResponse(a);
    }

    private Map<String, Object> bookingResponse(Appointment a) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", a.getId());
        result.put("sessionId", a.getSession().getId());
        result.put("bookingReference", a.getBookingReference().toString());
        result.put("appointmentNumber", a.getAppointmentNumber());
        result.put("estimatedTime", estimatedTime(a).toString());
        result.put("room", roomLabel(a.getSession()));
        result.put("status", a.getStatus().name());
        result.put("paymentStatus", a.getPaymentStatus().name());
        return result;
    }

    private Map<String, Object> appointmentListResponse(Appointment a) {
        Session s = a.getSession();
        Doctor doctor = s.getDoctor();
        Map<String, Object> doctorMap = new LinkedHashMap<>();
        doctorMap.put("id", doctor.getId());
        doctorMap.put("fullName", doctor.getUser().getFullName());
        doctorMap.put("specialisation", jdbcTemplate.query("select name from specialisations where id = ?", rs -> rs.next() ? rs.getString(1) : "", doctor.getSpecialisationId()));
        Map<String, Object> sessionMap = new LinkedHashMap<>();
        sessionMap.put("id", s.getId());
        sessionMap.put("date", s.getSessionDate().toString());
        sessionMap.put("startTime", s.getStartTime().toString());
        sessionMap.put("endTime", s.getEndTime().toString());
        sessionMap.put("type", s.getSessionType().name());
        sessionMap.put("room", roomLabel(s));
        sessionMap.put("status", s.getStatus().name());
        sessionMap.put("nowServing", s.getNowServing() == 0 ? null : s.getNowServing());
        sessionMap.put("doctor", doctorMap);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", a.getId());
        result.put("bookingReference", a.getBookingReference().toString());
        result.put("appointmentNumber", a.getAppointmentNumber());
        result.put("estimatedTime", estimatedTime(a).toString());
        result.put("status", a.getStatus().name());
        result.put("paymentStatus", a.getPaymentStatus().name());
        result.put("paymentMethod", a.getPaymentMethod() == null ? null : a.getPaymentMethod().name());
        result.put("session", sessionMap);
        long waitingBefore = appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(s.getId()).stream()
                .filter(other -> other.getAppointmentNumber() > s.getNowServing())
                .filter(other -> other.getAppointmentNumber() < a.getAppointmentNumber())
                .filter(other -> ACTIVE_STATUSES.contains(other.getStatus()))
                .count();
        result.put("patientsBeforeMe", waitingBefore);
        return result;
    }

    private LocalTime estimatedTime(Appointment a) {
        Session s = a.getSession();
        return s.getStartsAt().atZone(COLOMBO)
                .plusMinutes((long) (a.getAppointmentNumber() - 1) * s.getMinutesPerPatient() + s.getDelayMinutes())
                .toLocalTime();
    }

    private String roomLabel(Session s) {
        return s.getRoomId() == null ? null : roomRepository.findById(s.getRoomId()).map(Room::getName).orElse(null);
    }

    private String normaliseName(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    private void publishAvailability(Session session) {
        int numbersLeft = Math.max(0, session.getMaxPatients() - session.getLastAppointmentNumber());
        messagingTemplate.convertAndSend("/topic/sessions/" + session.getId() + "/availability",
                Map.of("sessionId", session.getId(), "numbersLeft", numbersLeft));
    }
}

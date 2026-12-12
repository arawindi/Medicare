package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.AppointmentRepository;
import com.medichannel.repository.RoomRepository;
import com.medichannel.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReceptionService {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final RoomRepository roomRepository;
    private final AppointmentService appointmentService;
    private final AuditLogService auditLogService;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listToday(String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        LocalDate today = LocalDate.now(COLOMBO);
        return appointmentRepository.findAll().stream()
                .filter(a -> a.getSession().getSessionDate().equals(today))
                .filter(a -> q.isBlank() || a.getPatient().getUser().getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || a.getBookingReference().toString().toLowerCase(Locale.ROOT).contains(q))
                .sorted(Comparator.comparing((Appointment a) -> a.getSession().getStartsAt()))
                .map(this::managerRow).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listWalkInSessions() {
        LocalDate today = LocalDate.now(COLOMBO);
        Instant now = Instant.now();
        return sessionRepository.findAll().stream()
                .filter(s -> s.getSessionDate().equals(today))
                .filter(s -> s.getSessionType() == SessionType.PHYSICAL)
                .filter(s -> s.getStatus() == SessionStatus.SCHEDULED || s.getStatus() == SessionStatus.OPEN)
                .filter(s -> now.isBefore(s.getStartsAt().minusSeconds(60 * 60)))
                .filter(s -> s.getLastAppointmentNumber() < s.getMaxPatients())
                .sorted(Comparator.comparing(Session::getStartsAt))
                .map(s -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", s.getId());
                    row.put("doctorName", s.getDoctor().getUser().getFullName());
                    row.put("startTime", s.getStartTime().toString());
                    row.put("endTime", s.getEndTime().toString());
                    row.put("roomName", s.getRoomId() == null ? null : roomRepository.findById(s.getRoomId()).map(Room::getName).orElse(null));
                    row.put("numbersLeft", Math.max(0, s.getMaxPatients() - s.getLastAppointmentNumber()));
                    return row;
                }).toList();
    }

    @Transactional
    public Map<String, Object> bookWalkIn(Long managerId, String ipAddress,
                                          Long sessionId, String fullName, String phone, String nic) {
        Map<String, Object> result = appointmentService.bookWalkIn(managerId, sessionId, fullName, phone, nic);
        auditLogService.record(managerId, "WALK_IN_BOOKING", "APPOINTMENT", String.valueOf(result.get("id")), ipAddress);
        return result;
    }

    @Transactional
    public void checkIn(Long appointmentId) {
        Appointment a = appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        if (a.getSession().getSessionType() != SessionType.PHYSICAL) throw new BusinessRuleException("Only physical appointments can be checked in");
        if (a.getStatus() != AppointmentStatus.BOOKED) throw new ConflictException("Only BOOKED appointments can be checked in");
        if (a.getSession().getStatus() == SessionStatus.CANCELLED || a.getSession().getStatus() == SessionStatus.COMPLETED) {
            throw new ConflictException("This session is closed");
        }
        a.setStatus(AppointmentStatus.ARRIVED);
        a.setCheckedInAt(Instant.now());
        appointmentRepository.save(a);
        messagingTemplate.convertAndSend("/topic/sessions/" + a.getSession().getId() + "/queue",
                Map.of("sessionId", a.getSession().getId(), "nowServing", a.getSession().getNowServing(), "checkedInAppointmentId", a.getId()));
    }

    @Transactional
    public void recordPayment(Long appointmentId, String status, String method) {
        Appointment a = appointmentRepository.findByIdForUpdate(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        try {
            PaymentStatus paymentStatus = PaymentStatus.valueOf(status.toUpperCase(Locale.ROOT));
            PaymentMethod paymentMethod = method == null || method.isBlank() ? null : PaymentMethod.valueOf(method.toUpperCase(Locale.ROOT));
            if (paymentStatus == PaymentStatus.PAID && paymentMethod == null) throw new BusinessRuleException("Choose CASH or CARD for a paid appointment");
            if (paymentStatus == PaymentStatus.PENDING && paymentMethod != null) throw new BusinessRuleException("A pending payment cannot have a payment method");
            if (a.getPaymentStatus() == PaymentStatus.PAID
                    && (paymentStatus != PaymentStatus.PAID || paymentMethod != a.getPaymentMethod())) {
                throw new ConflictException("A recorded payment cannot be changed back or assigned a different method");
            }
            if (a.getStatus() == AppointmentStatus.CANCELLED || a.getStatus() == AppointmentStatus.NO_SHOW) {
                throw new ConflictException("Payment cannot be recorded for a cancelled or no-show appointment");
            }
            a.setPaymentStatus(paymentStatus);
            a.setPaymentMethod(paymentMethod);
            appointmentRepository.save(a);
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Payment status or method is invalid");
        }
    }

    private Map<String, Object> managerRow(Appointment a) {
        Session s = a.getSession();
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", a.getId());
        row.put("reference", a.getBookingReference().toString());
        row.put("sessionId", s.getId());
        row.put("number", a.getAppointmentNumber());
        row.put("patientName", a.getPatient().getUser().getFullName());
        row.put("status", a.getStatus().name());
        row.put("paymentStatus", a.getPaymentStatus().name());
        row.put("paymentMethod", a.getPaymentMethod() == null ? null : a.getPaymentMethod().name());
        row.put("doctorName", s.getDoctor().getUser().getFullName());
        row.put("startTime", s.getStartTime().toString());
        row.put("endTime", s.getEndTime().toString());
        row.put("type", s.getSessionType().name());
        row.put("roomName", s.getRoomId() == null ? null : roomRepository.findById(s.getRoomId()).map(Room::getName).orElse(null));
        row.put("estimatedTime", a.getEstimatedTime().toString());
        // Do not return reason_for_visit, consultation notes, prescriptions or chat to managers.
        return row;
    }
}

package com.medichannel.service;

import com.medichannel.entity.*;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.cache.CacheManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class SessionManagementService {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private static final List<AppointmentStatus> ACTIVE = List.of(AppointmentStatus.BOOKED, AppointmentStatus.ARRIVED, AppointmentStatus.IN_CONSULTATION);

    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;
    private final DoctorRepository doctorRepository;
    private final RoomRepository roomRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;
    private final JdbcTemplate jdbcTemplate;
    private final CacheManager cacheManager;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    public record SessionInput(Long doctorId, String date, String startTime, String endTime,
                              String type, Long roomId, Integer maxPatients,
                              Integer minutesPerPatient, BigDecimal fee) {}

    @Transactional
    public Map<String, Object> create(Long actorId, SessionInput input) {
        if (input == null || input.doctorId() == null) throw new BusinessRuleException("A doctor is required");
        Doctor doctor = doctorRepository.findById(input.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        if (!doctor.getUser().isActive()) throw new BusinessRuleException("Cannot schedule an inactive doctor account");
        Session session = buildSession(null, doctor, actorId, input);
        try {
            Session saved = sessionRepository.saveAndFlush(session);
            evictPublicCaches();
            return toSessionDto(saved, true);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("The doctor or room already has an overlapping session, or the session details violate a database rule");
        }
    }

    @Transactional
    public Map<String, Object> update(Long sessionId, Long actorId, SessionInput input) {
        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        if (session.getStatus() == SessionStatus.CANCELLED || session.getStatus() == SessionStatus.COMPLETED) {
            throw new ConflictException("Closed sessions cannot be edited");
        }
        if (input == null || input.doctorId() == null) throw new BusinessRuleException("A doctor is required");
        if (input.date() == null || input.startTime() == null || input.endTime() == null || input.type() == null
                || input.maxPatients() == null || input.minutesPerPatient() == null || input.fee() == null) {
            throw new BusinessRuleException("All session fields are required");
        }
        if (input.maxPatients() < session.getLastAppointmentNumber()) {
            throw new ConflictException("Maximum patients cannot be lower than the number already allocated");
        }
        Doctor doctor = doctorRepository.findById(input.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        if (!doctor.getUser().isActive()) throw new BusinessRuleException("Cannot schedule an inactive doctor account");
        SessionType requestedType;
        Instant requestedStart;
        Instant requestedEnd;
        try {
            requestedType = SessionType.valueOf(input.type().toUpperCase(Locale.ROOT));
            requestedStart = LocalDateTime.of(LocalDate.parse(input.date()), LocalTime.parse(input.startTime())).atZone(COLOMBO).toInstant();
            requestedEnd = LocalDateTime.of(LocalDate.parse(input.date()), LocalTime.parse(input.endTime())).atZone(COLOMBO).toInstant();
        } catch (RuntimeException ex) {
            throw new BusinessRuleException("Invalid date, time or session type");
        }
        boolean coreDetailsChanged = !session.getDoctor().getId().equals(doctor.getId())
                || session.getSessionType() != requestedType
                || !Objects.equals(session.getRoomId(), input.roomId())
                || !session.getStartsAt().equals(requestedStart)
                || !session.getEndsAt().equals(requestedEnd);
        if (session.getLastAppointmentNumber() > 0 && coreDetailsChanged) {
            throw new ConflictException("Doctor, date, time, type and room cannot be changed after appointment numbers have been allocated. Use the delay action to adjust timing.");
        }
        Session updated = buildSession(session, doctor, actorId, input);
        try {
            Session saved = sessionRepository.saveAndFlush(updated);
            publishQueue(saved);
            publishAvailability(saved);
            evictPublicCaches();
            return toSessionDto(saved, true);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("The doctor or room already has an overlapping session, or the session details violate a database rule");
        }
    }

    private Session buildSession(Session existing, Doctor doctor, Long actorId, SessionInput input) {
        if (input == null || input.date() == null || input.startTime() == null || input.endTime() == null || input.type() == null
                || input.maxPatients() == null || input.minutesPerPatient() == null || input.fee() == null) {
            throw new BusinessRuleException("All session fields are required");
        }
        LocalDate date;
        LocalTime start;
        LocalTime end;
        SessionType type;
        try {
            date = LocalDate.parse(input.date());
            start = LocalTime.parse(input.startTime());
            end = LocalTime.parse(input.endTime());
            type = SessionType.valueOf(input.type().toUpperCase(Locale.ROOT));
        } catch (RuntimeException ex) {
            throw new BusinessRuleException("Invalid date, time or session type");
        }
        if (!end.isAfter(start)) throw new BusinessRuleException("Session end time must be after start time");
        if (input.maxPatients() < 1 || input.maxPatients() > 60) throw new BusinessRuleException("Maximum patients must be between 1 and 60");
        if (input.minutesPerPatient() < 5 || input.minutesPerPatient() > 30) throw new BusinessRuleException("Minutes per patient must be between 5 and 30");
        if (input.fee().signum() < 0) throw new BusinessRuleException("Fee cannot be negative");
        if (type == SessionType.PHYSICAL && input.roomId() == null) throw new BusinessRuleException("Physical sessions require a room");
        if (type == SessionType.ONLINE && input.roomId() != null) throw new BusinessRuleException("Online sessions cannot have a room");
        if (input.roomId() != null && roomRepository.findById(input.roomId()).filter(Room::isActive).isEmpty()) {
            throw new ResourceNotFoundException("Active room not found");
        }

        Session s = existing == null ? new Session() : existing;
        s.setDoctor(doctor);
        s.setSessionType(type);
        s.setRoomId(input.roomId());
        s.setStartsAt(LocalDateTime.of(date, start).atZone(COLOMBO).toInstant());
        s.setEndsAt(LocalDateTime.of(date, end).atZone(COLOMBO).toInstant());
        s.setMaxPatients(input.maxPatients().shortValue());
        s.setMinutesPerPatient(input.minutesPerPatient().shortValue());
        s.setFee(input.fee());
        if (existing == null) {
            if (actorId != null) {
                s.setCreatedBy(userRepository.getReferenceById(actorId));
            }
            s.setStatus(SessionStatus.SCHEDULED);
            s.setDelayMinutes(0);
            s.setLastAppointmentNumber((short) 0);
            s.setNowServing((short) 0);
        }
        return s;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listManagerSessions() {
        return sessionRepository.findAll().stream().sorted(Comparator.comparing(Session::getStartsAt))
                .map(s -> toSessionDto(s, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listDoctorSessions(Long userId) {
        return sessionRepository.findByDoctor_User_IdOrderByStartsAtAsc(userId).stream()
                .map(s -> toSessionDto(s, true)).toList();
    }

    @Transactional(readOnly = true)
    @org.springframework.cache.annotation.Cacheable(value = "sessionDetails", key = "#id")
    public Map<String, Object> getPublicSession(Long id) {
        Session s = sessionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        return toSessionDto(s, true);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDoctorSession(Long userId, Long id) {
        Session s = sessionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        verifyDoctorOwns(userId, s);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("session", toSessionDto(s, true));
        List<Map<String, Object>> patients = appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(id).stream().map(a -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", a.getId());
            row.put("number", a.getAppointmentNumber());
            row.put("fullName", a.getPatient().getUser().getFullName());
            row.put("type", s.getSessionType().name());
            row.put("status", a.getStatus().name());
            row.put("checkInStatus", a.getCheckedInAt() == null ? "NOT_ARRIVED" : "ARRIVED");
            return row;
        }).toList();
        result.put("patients", patients);
        return result;
    }

    @Transactional
    public void startDoctorSession(Long userId, Long id) {
        Session s = sessionRepository.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        verifyDoctorOwns(userId, s);
        if (s.getStatus() != SessionStatus.SCHEDULED && s.getStatus() != SessionStatus.OPEN) throw new ConflictException("Session cannot be started in its current state");
        s.setStatus(SessionStatus.IN_PROGRESS);
        sessionRepository.save(s);
        publishQueue(s);
    }

    @Transactional
    public void endDoctorSession(Long userId, Long id) {
        Session s = sessionRepository.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        verifyDoctorOwns(userId, s);
        if (s.getStatus() == SessionStatus.CANCELLED || s.getStatus() == SessionStatus.COMPLETED) throw new ConflictException("Session is already closed");
        boolean hasConsultation = appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(id).stream()
                .anyMatch(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION);
        if (hasConsultation) throw new ConflictException("Finish the active consultation before ending the session");
        s.setStatus(SessionStatus.COMPLETED);
        sessionRepository.save(s);
        publishQueue(s);
    }

    @Transactional
    public Map<String, Object> delaySession(Long sessionId, int minutes) {
        if (minutes <= 0 || minutes > 480) throw new BusinessRuleException("Delay must be between 1 and 480 minutes");
        Session s = sessionRepository.findByIdForUpdate(sessionId).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        if (s.getStatus() == SessionStatus.CANCELLED || s.getStatus() == SessionStatus.COMPLETED) throw new ConflictException("Closed sessions cannot be delayed");
        s.setDelayMinutes(Math.addExact(s.getDelayMinutes(), minutes));
        sessionRepository.save(s);
        evictPublicCaches();
        appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(sessionId).stream()
                .filter(a -> ACTIVE.contains(a.getStatus()))
                .forEach(a -> notificationService.notifyUser(a.getPatient().getId(), "SESSION_DELAYED", sessionId, a.getId(),
                        "Your session has been delayed by " + minutes + " minutes."));
        messagingTemplate.convertAndSend("/topic/sessions/" + sessionId + "/queue", Map.of(
                "sessionId", sessionId, "nowServing", s.getNowServing(), "delayMinutes", s.getDelayMinutes()));
        return toSessionDto(s, true);
    }

    @Transactional
    public Map<String, Object> cancelSession(Long sessionId, Long actorId, String ipAddress) {
        Session s = sessionRepository.findByIdForUpdate(sessionId).orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        if (s.getStatus() == SessionStatus.COMPLETED) throw new ConflictException("Completed sessions cannot be cancelled");
        if (s.getStatus() == SessionStatus.CANCELLED) return Map.of("cancelledAppointments", 0);
        int count = 0;
        for (Appointment a : appointmentRepository.findBySession_IdOrderByAppointmentNumberAsc(sessionId)) {
            if (ACTIVE.contains(a.getStatus())) {
                boolean wasInConsultation = a.getStatus() == AppointmentStatus.IN_CONSULTATION;
                a.setStatus(AppointmentStatus.CANCELLED);
                a.setCancelledAt(Instant.now());
                if (wasInConsultation) {
                    consultationRepository.findByAppointment_Id(a.getId()).ifPresent(c -> {
                        c.setEndedAt(Instant.now());
                        consultationRepository.save(c);
                    });
                    messagingTemplate.convertAndSend("/topic/consultations/" + a.getId(), Map.of("type", "ENDED"));
                }
                appointmentRepository.save(a);
                notificationService.notifyUser(a.getPatient().getId(), "SESSION_CANCELLED", sessionId, a.getId(), "Your channelling session has been cancelled.");
                count++;
            }
        }
        s.setStatus(SessionStatus.CANCELLED);
        sessionRepository.save(s);
        auditLogService.record(actorId, "SESSION_CANCELLED", "SESSION", String.valueOf(sessionId), ipAddress);
        publishQueue(s);
        publishAvailability(s);
        evictPublicCaches();
        return Map.of("cancelledAppointments", count);
    }

    private void verifyDoctorOwns(Long userId, Session session) {
        if (!session.getDoctor().getUser().getId().equals(userId)) throw new AccessDeniedException("You do not own this session");
    }

    @Transactional(readOnly = true)
    @org.springframework.cache.annotation.Cacheable("publicSessions")
    public List<Map<String, Object>> listPublicSessions() {
        return sessionRepository.findAll().stream()
                .filter(s -> s.getStatus() != SessionStatus.CANCELLED && s.getStatus() != SessionStatus.COMPLETED)
                .sorted(Comparator.comparing(Session::getStartsAt))
                .map(s -> toSessionDto(s, true)).toList();
    }

    public Map<String, Object> toSessionDto(Session s, boolean includeDoctor) {
        Map<String, Object> result = new LinkedHashMap<>();
        Doctor d = s.getDoctor();
        result.put("id", s.getId());
        result.put("doctorId", d.getId());
        result.put("doctorName", d.getUser().getFullName());
        result.put("specialisation", jdbcTemplate.query("select name from specialisations where id = ?", rs -> rs.next() ? rs.getString(1) : "", d.getSpecialisationId()));
        result.put("date", s.getSessionDate().toString());
        result.put("sessionDate", s.getSessionDate().toString());
        result.put("startTime", s.getStartTime().toString());
        result.put("endTime", s.getEndTime().toString());
        result.put("type", s.getSessionType().name());
        result.put("sessionType", s.getSessionType().name());
        result.put("roomId", s.getRoomId());
        String roomName = s.getRoomId() == null ? null : roomRepository.findById(s.getRoomId()).map(Room::getName).orElse(null);
        result.put("room", roomName);
        result.put("roomName", roomName);
        result.put("maxPatients", s.getMaxPatients());
        result.put("minutesPerPatient", s.getMinutesPerPatient());
        result.put("fee", s.getFee());
        result.put("status", s.getStatus().name());
        result.put("delayMinutes", s.getDelayMinutes());
        result.put("nowServing", s.getNowServing() == 0 ? null : s.getNowServing());
        result.put("numbersLeft", Math.max(0, s.getMaxPatients() - s.getLastAppointmentNumber()));
        result.put("bookedCount", s.getLastAppointmentNumber());
        if (includeDoctor) {
            Map<String, Object> doc = new LinkedHashMap<>();
            doc.put("id", d.getId());
            doc.put("fullName", d.getUser().getFullName());
            doc.put("slmcNumber", d.getSlmcNumber());
            doc.put("qualifications", d.getQualifications());
            doc.put("bio", d.getBio());
            doc.put("specialisation", jdbcTemplate.query("select name from specialisations where id = ?", rs -> rs.next() ? rs.getString(1) : "", d.getSpecialisationId()));
            result.put("doctor", doc);
        }
        return result;
    }

    private void publishQueue(Session s) {
        messagingTemplate.convertAndSend("/topic/sessions/" + s.getId() + "/queue",
                Map.of("sessionId", s.getId(), "nowServing", s.getNowServing(), "status", s.getStatus().name()));
    }
    private void publishAvailability(Session s) {
        messagingTemplate.convertAndSend("/topic/sessions/" + s.getId() + "/availability",
                Map.of("sessionId", s.getId(), "numbersLeft", Math.max(0, s.getMaxPatients() - s.getLastAppointmentNumber())));
    }
    private void evictPublicCaches() {
        for (String name : List.of("doctors", "sessions", "sessionDetails", "publicSessions")) {
            var cache = cacheManager.getCache(name);
            if (cache != null) cache.clear();
        }
    }
}

package com.medichannel.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

@Entity
@Table(name = "sessions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Session {
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "doctor_id", nullable = false)
    private Doctor doctor;

    @Column(name = "room_id")
    private Long roomId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "session_type", nullable = false, columnDefinition = "session_type")
    private SessionType sessionType;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(name = "max_patients", nullable = false)
    private short maxPatients;

    @Column(name = "minutes_per_patient", nullable = false)
    private short minutesPerPatient;

    @Column(name = "fee_lkr", nullable = false, precision = 10, scale = 2)
    private BigDecimal fee;

    @Column(name = "delay_minutes", nullable = false)
    private int delayMinutes;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "status", nullable = false, columnDefinition = "session_status")
    private SessionStatus status;

    @Column(name = "last_appointment_number", nullable = false)
    private short lastAppointmentNumber;

    @Column(name = "now_serving_number", nullable = false)
    private short nowServing;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    @Transient public Long getDoctorId() { return doctor == null ? null : doctor.getId(); }
    @Transient public LocalDate getSessionDate() { return startsAt == null ? null : startsAt.atZone(COLOMBO).toLocalDate(); }
    @Transient public LocalTime getStartTime() { return startsAt == null ? null : startsAt.atZone(COLOMBO).toLocalTime(); }
    @Transient public LocalTime getEndTime() { return endsAt == null ? null : endsAt.atZone(COLOMBO).toLocalTime(); }
}

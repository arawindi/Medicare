package com.medichannel.entity;

import com.medichannel.security.AesGcmConverter;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "consultations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Consultation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "appointment_id", nullable = false, unique = true)
    private Appointment appointment;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "diagnosis")
    private String diagnosis;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "advice")
    private String advice;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "prescription")
    private String prescription;

    @Column(name = "completed_at")
    private Instant completedAt;
}
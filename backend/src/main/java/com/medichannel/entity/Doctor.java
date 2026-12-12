package com.medichannel.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "doctors")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Doctor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "specialisation_id", nullable = false)
    private Long specialisationId;

    @Column(name = "slmc_registration_no", nullable = false, unique = true, length = 30)
    private String slmcNumber;

    @Column(name = "qualifications", nullable = false, columnDefinition = "text")
    private String qualifications;

    @Column(name = "default_fee_lkr", nullable = false, precision = 10, scale = 2)
    private BigDecimal defaultFeeLkr;

    @Column(name = "bio", columnDefinition = "text")
    private String bio;

    @Column(name = "is_public", nullable = false)
    private boolean publicProfile = true;
}

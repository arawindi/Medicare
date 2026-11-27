package com.medichannel.entity;

import com.medichannel.security.AesGcmConverter;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "patients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "nic", nullable = false)
    private String nic;

    @Column(name = "nic_hash", nullable = false, unique = true)
    private String nicHash;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "date_of_birth", nullable = false)
    private String dateOfBirth;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "gender", nullable = false)
    private String gender;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "phone", nullable = false)
    private String phone;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "email", nullable = false)
    private String email;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "address", nullable = false)
    private String address;
}
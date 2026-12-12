package com.medichannel.entity;

import com.medichannel.security.AesGcmConverter;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "role", nullable = false, columnDefinition = "account_role")
    private Role role;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "full_name_enc", nullable = false, columnDefinition = "bytea")
    private String fullName;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "email_enc", nullable = false, columnDefinition = "bytea")
    private String email;

    @Column(name = "email_hmac", nullable = false, unique = true, columnDefinition = "bytea")
    private byte[] emailHash;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "nic_enc", columnDefinition = "bytea")
    private String nic;

    @Column(name = "nic_hmac", unique = true, columnDefinition = "bytea")
    private byte[] nicHash;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "date_of_birth_enc", columnDefinition = "bytea")
    private String dateOfBirth;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "phone_enc", columnDefinition = "bytea")
    private String phone;

    @Convert(converter = AesGcmConverter.class)
    @Column(name = "address_enc", columnDefinition = "bytea")
    private String address;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword;

    @Column(name = "failed_login_count", nullable = false)
    private short failedLoginAttempts;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;
}

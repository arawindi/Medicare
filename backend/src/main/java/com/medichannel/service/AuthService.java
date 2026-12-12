package com.medichannel.service;

import com.medichannel.entity.Patient;
import com.medichannel.entity.Role;
import com.medichannel.entity.User;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.AccountLockedException;
import com.medichannel.repository.PatientRepository;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.HmacHashService;
import com.medichannel.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final Pattern NIC_PATTERN = Pattern.compile("^(\\d{9}[VvXx]|\\d{12})$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^07\\d{8}$");
    private static final Pattern PASSWORD_PATTERN = Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z\\d]).{8,}$");

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final HmacHashService hmacHashService;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuditLogService auditLogService;

    @Transactional
    public Map<String, Object> registerCustomer(String fullName, String nic, String dateOfBirth,
            String gender, String phone, String email, String address, String password, String ipAddress) {
        String cleanName = required(fullName, "Full name");
        String cleanEmail = required(email, "Email").toLowerCase(java.util.Locale.ROOT);
        String cleanNic = required(nic, "NIC").toUpperCase(java.util.Locale.ROOT);
        String cleanDob = required(dateOfBirth, "Date of birth");
        try {
            java.time.LocalDate dob = java.time.LocalDate.parse(cleanDob);
            if (dob.isAfter(java.time.LocalDate.now(java.time.ZoneId.of("Asia/Colombo")))) {
                throw new IllegalArgumentException("Date of birth cannot be in the future");
            }
        } catch (java.time.format.DateTimeParseException ex) {
            throw new IllegalArgumentException("Date of birth must use YYYY-MM-DD format");
        }
        String cleanGender = required(gender, "Gender").toUpperCase(java.util.Locale.ROOT);
        String cleanPhone = required(phone, "Phone");
        String cleanAddress = required(address, "Address");
        validatePassword(password);

        if (!NIC_PATTERN.matcher(cleanNic).matches()) throw new IllegalArgumentException("Invalid Sri Lankan NIC format");
        if (!PHONE_PATTERN.matcher(cleanPhone).matches()) throw new IllegalArgumentException("Phone must match 07XXXXXXXX");
        if (!java.util.Set.of("FEMALE", "MALE", "OTHER", "PREFER_NOT_TO_SAY").contains(cleanGender)) {
            throw new IllegalArgumentException("Invalid gender value");
        }

        byte[] emailHash = hmacHashService.hash(cleanEmail);
        byte[] nicHash = hmacHashService.hash(cleanNic);
        if (userRepository.existsByEmailHash(emailHash) || patientRepository.existsByNicHash(nicHash)) {
            throw new ConflictException("Email or NIC is already registered");
        }

        User user = User.builder()
                .role(Role.CUSTOMER)
                .fullName(cleanName)
                .email(cleanEmail)
                .emailHash(emailHash)
                .nic(cleanNic)
                .nicHash(nicHash)
                .dateOfBirth(cleanDob)
                .phone(cleanPhone)
                .address(cleanAddress)
                .passwordHash(passwordEncoder.encode(password))
                .active(true)
                .mustChangePassword(false)
                .failedLoginAttempts((short) 0)
                .build();
        User saved = userRepository.saveAndFlush(user);
        // @MapsId derives patients.user_id from the persisted User. Do not preset the new Patient ID:\n        // a non-null ID makes Spring Data treat the instance as detached and call merge().\n        patientRepository.saveAndFlush(Patient.builder().user(saved).gender(cleanGender).build());
        auditLogService.record(saved.getId(), "REGISTER", "USER", String.valueOf(saved.getId()), ipAddress);

        String token = jwtTokenProvider.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return Map.of("token", token, "role", saved.getRole().name(), "fullName", saved.getFullName(), "mustChangePassword", false);
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public Map<String, Object> login(String email, String password, String ipAddress) {
        byte[] emailHash = hmacHashService.hash(email);
        User user = userRepository.findByEmailHash(emailHash)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        Instant now = Instant.now();
        if (!user.isActive()) throw new BadCredentialsException("Invalid email or password");
        if (user.getLockedUntil() != null && now.isBefore(user.getLockedUntil())) throw new AccountLockedException();
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            int attempts = Math.min(5, user.getFailedLoginAttempts() + 1);
            user.setFailedLoginAttempts((short) attempts);
            if (attempts >= 5) user.setLockedUntil(now.plus(15, ChronoUnit.MINUTES));
            userRepository.save(user);
            auditLogService.record(user.getId(), "LOGIN_FAILED", "USER", String.valueOf(user.getId()), ipAddress);
            throw new BadCredentialsException("Invalid email or password");
        }

        user.setFailedLoginAttempts((short) 0);
        user.setLockedUntil(null);
        user.setLastLoginAt(now);
        userRepository.save(user);
        auditLogService.record(user.getId(), "LOGIN", "USER", String.valueOf(user.getId()), ipAddress);
        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return Map.of("token", token, "role", user.getRole().name(), "fullName", user.getFullName(),
                "mustChangePassword", user.isMustChangePassword());
    }

    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId).orElseThrow(() -> new BadCredentialsException("Invalid account"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        validatePassword(newPassword);
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Choose a password different from the current password");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        user.setFailedLoginAttempts((short) 0);
        user.setLockedUntil(null);
        userRepository.save(user);
    }

    private static String required(String value, String label) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(label + " is required");
        return value.trim();
    }

    private static void validatePassword(String password) {
        if (password == null || !PASSWORD_PATTERN.matcher(password).matches()) {
            throw new IllegalArgumentException("Password must be 8+ characters with a letter, number and symbol");
        }
    }
}

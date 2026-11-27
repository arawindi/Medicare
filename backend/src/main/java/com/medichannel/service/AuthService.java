package com.medichannel.service;

import com.medichannel.entity.Patient;
import com.medichannel.entity.Role;
import com.medichannel.entity.User;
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
    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z\\d]).{8,}$");

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final HmacHashService hmacHashService;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional
    public Map<String, Object> registerCustomer(
            String fullName,
            String nic,
            String dateOfBirth,
            String gender,
            String phone,
            String email,
            String address,
            String password) {

        String normalizedEmail = email.trim().toLowerCase();
        String normalizedNic = nic.trim().toUpperCase();
        String normalizedPhone = phone.trim();

        if (!NIC_PATTERN.matcher(normalizedNic).matches()) {
            throw new IllegalArgumentException("Invalid Sri Lankan NIC format");
        }
        if (!PHONE_PATTERN.matcher(normalizedPhone).matches()) {
            throw new IllegalArgumentException("Phone must match 07XXXXXXXX");
        }
        if (!PASSWORD_PATTERN.matcher(password).matches()) {
            throw new IllegalArgumentException("Password must be 8+ characters with a letter, number, and symbol");
        }

        String emailHash = hmacHashService.hash(normalizedEmail);
        String nicHash = hmacHashService.hash(normalizedNic);

        if (userRepository.existsByEmailHash(emailHash) || patientRepository.existsByNicHash(nicHash)) {
            throw new IllegalStateException("Email or NIC already exists");
        }

        User user = User.builder()
                .email(normalizedEmail)
                .emailHash(emailHash)
                .fullName(fullName.trim())
                .passwordHash(passwordEncoder.encode(password))
                .role(Role.CUSTOMER)
                .active(true)
                .mustChangePassword(false)
                .failedLoginAttempts(0)
                .build();

        User savedUser = userRepository.save(user);

        Patient patient = Patient.builder()
                .user(savedUser)
                .fullName(fullName.trim())
                .nic(normalizedNic)
                .nicHash(nicHash)
                .dateOfBirth(dateOfBirth.trim())
                .gender(gender.trim())
                .phone(normalizedPhone)
                .email(normalizedEmail)
                .address(address.trim())
                .build();

        patientRepository.save(patient);

        String token = jwtTokenProvider.generateToken(savedUser.getId(), savedUser.getEmail(), savedUser.getRole().name());
        return Map.of(
                "token", token,
                "role", savedUser.getRole().name(),
                "fullName", savedUser.getFullName()
        );
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public Map<String, Object> login(String email, String password) {
        String emailHash = hmacHashService.hash(email);
        User user = userRepository.findByEmailHash(emailHash)
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        Instant now = Instant.now();
        if (!user.isActive()) {
            throw new BadCredentialsException("Invalid credentials");
        }
        if (user.getLockedUntil() != null && now.isBefore(user.getLockedUntil())) {
            throw new BadCredentialsException("Invalid credentials");
        }

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= 5) {
                user.setLockedUntil(now.plus(15, ChronoUnit.MINUTES));
            }
            userRepository.save(user);
            throw new BadCredentialsException("Invalid credentials");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return Map.of(
                "token", token,
                "role", user.getRole().name(),
                "fullName", user.getFullName(),
                "mustChangePassword", user.isMustChangePassword()
        );
    }
}
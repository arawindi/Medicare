package com.medichannel.config;

import com.medichannel.entity.Role;
import com.medichannel.entity.User;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.HmacHashService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminStartupSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final HmacHashService hmacHashService;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Value("${app.admin.full-name}")
    private String adminFullName;

    @Override
    public void run(String... args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            return;
        }
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }
        String emailHash = hmacHashService.hash(adminEmail);
        if (userRepository.existsByEmailHash(emailHash)) {
            return;
        }

        User admin = User.builder()
                .email(adminEmail.trim().toLowerCase())
                .emailHash(emailHash)
                .fullName(adminFullName)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role(Role.ADMIN)
                .active(true)
                .mustChangePassword(false)
                .failedLoginAttempts(0)
                .build();

        userRepository.save(admin);
    }
}
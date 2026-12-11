package com.medichannel.controller;

import com.medichannel.service.AuthService;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    public record RegisterRequest(@NotBlank String fullName, @NotBlank String nic,
            @NotBlank String dateOfBirth, @NotBlank String gender, @NotBlank String phone,
            @NotBlank @Email String email, @NotBlank String address, @NotBlank String password) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank String newPassword) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req, HttpServletRequest request) {
        Map<String, Object> result = authService.registerCustomer(req.fullName(), req.nic(), req.dateOfBirth(),
                req.gender(), req.phone(), req.email(), req.address(), req.password(), request.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req, HttpServletRequest request) {
        return ResponseEntity.ok(authService.login(req.email(), req.password(), request.getRemoteAddr()));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(Long.parseLong(authentication.getName()), req.currentPassword(), req.newPassword());
        return ResponseEntity.noContent().build();
    }
}

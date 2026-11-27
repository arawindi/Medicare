package com.medichannel.controller;

import com.medichannel.service.AuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank String nic,
            @NotBlank String dateOfBirth,
            @NotBlank String gender,
            @NotBlank String phone,
            @NotBlank @Email String email,
            @NotBlank String address,
            @NotBlank String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    @PostMapping("/register")
    public ResponseEntity> register(@Valid @RequestBody RegisterRequest req) {
        Map<String, Object> result = authService.registerCustomer(
                req.fullName(),
                req.nic(),
                req.dateOfBirth(),
                req.gender(),
                req.phone(),
                req.email(),
                req.address(),
                req.password()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/login")
    public ResponseEntity> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req.email(), req.password()));
    }
}
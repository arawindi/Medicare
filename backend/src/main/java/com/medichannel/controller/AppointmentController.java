package com.medichannel.controller;

import com.medichannel.service.AppointmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patient/appointments")
@PreAuthorize("hasRole('CUSTOMER')")
@RequiredArgsConstructor
public class AppointmentController {

    private final AppointmentService appointmentService;

    public record BookAppointmentRequest(
            @NotNull Long sessionId,
            @NotBlank String reasonForVisit
    ) {}

    @PostMapping
    public ResponseEntity> book(
            Authentication authentication,
            @Valid @RequestBody BookAppointmentRequest req) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.bookAppointment(userId, req.sessionId(), req.reasonForVisit()));
    }

    @GetMapping
    public ResponseEntity<List>> myAppointments(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(appointmentService.getMyAppointments(userId));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Void> cancel(Authentication authentication, @PathVariable Long id) {
        Long userId = Long.parseLong(authentication.getName());
        appointmentService.cancelAppointment(userId, id);
        return ResponseEntity.noContent().build();
    }
}
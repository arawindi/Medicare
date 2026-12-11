package com.medichannel.controller;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.medichannel.service.AppointmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@PreAuthorize("hasRole('CUSTOMER')")
@RequiredArgsConstructor
public class AppointmentController {
    private final AppointmentService appointmentService;

    public record BookAppointmentRequest(@NotNull Long sessionId,
            @JsonAlias("reason") @NotBlank @Size(min = 5, max = 500) String reasonForVisit) {}

    @PostMapping
    public ResponseEntity<?> book(Authentication authentication, @Valid @RequestBody BookAppointmentRequest req) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.bookAppointment(userId, req.sessionId(), req.reasonForVisit()));
    }

    @GetMapping("/mine")
    public ResponseEntity<List<Map<String, Object>>> myAppointments(Authentication authentication) {
        return ResponseEntity.ok(appointmentService.getMyAppointments(Long.parseLong(authentication.getName())));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Void> cancel(Authentication authentication, @PathVariable Long id) {
        appointmentService.cancelAppointment(Long.parseLong(authentication.getName()), id);
        return ResponseEntity.noContent().build();
    }
}

package com.medichannel.controller;

import com.medichannel.service.SessionManagementService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class SessionManagementController {
    private final SessionManagementService sessionService;

    public record SaveSessionRequest(@NotNull Long doctorId, @NotBlank String date,
            @NotBlank String startTime, @NotBlank String endTime,
            @NotBlank String type, Long roomId,
            @NotNull @Min(1) @Max(60) Integer maxPatients,
            @NotNull @Min(5) @Max(30) Integer minutesPerPatient,
            @NotNull @DecimalMin("0.00") BigDecimal fee) {}
    public record DelayRequest(@NotNull @Min(1) @Max(480) Integer minutes) {}

    @GetMapping("/api/manager/sessions")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<List<Map<String, Object>>> listManagerSessions() {
        return ResponseEntity.ok(sessionService.listManagerSessions());
    }

    @GetMapping("/api/manager/sessions/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Map<String, Object>> managerGetSession(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.getPublicSession(id));
    }

    @PostMapping("/api/manager/sessions")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<?> create(@Valid @RequestBody SaveSessionRequest req, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sessionService.create(
                Long.parseLong(authentication.getName()), toInput(req)));
    }

    @PutMapping("/api/manager/sessions/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody SaveSessionRequest req, Authentication authentication) {
        return ResponseEntity.ok(sessionService.update(id, Long.parseLong(authentication.getName()), toInput(req)));
    }

    @PostMapping("/api/manager/sessions/{id}/delay")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<?> delay(@PathVariable Long id, @Valid @RequestBody DelayRequest req) {
        return ResponseEntity.ok(sessionService.delaySession(id, req.minutes()));
    }

    @PostMapping("/api/manager/sessions/{id}/cancel")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<?> cancel(@PathVariable Long id, Authentication authentication, HttpServletRequest request) {
        return ResponseEntity.ok(sessionService.cancelSession(id, Long.parseLong(authentication.getName()), request.getRemoteAddr()));
    }

    @GetMapping("/api/doctor/sessions")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<List<Map<String, Object>>> listDoctorSessions(Authentication authentication) {
        return ResponseEntity.ok(sessionService.listDoctorSessions(Long.parseLong(authentication.getName())));
    }

    @GetMapping("/api/doctor/sessions/{id}")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Map<String, Object>> doctorSession(Authentication authentication, @PathVariable Long id) {
        return ResponseEntity.ok(sessionService.getDoctorSession(Long.parseLong(authentication.getName()), id));
    }

    @PostMapping("/api/doctor/sessions/{id}/start")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> start(Authentication authentication, @PathVariable Long id) {
        sessionService.startDoctorSession(Long.parseLong(authentication.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/doctor/sessions/{id}/end")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> end(Authentication authentication, @PathVariable Long id) {
        sessionService.endDoctorSession(Long.parseLong(authentication.getName()), id);
        return ResponseEntity.noContent().build();
    }

    private SessionManagementService.SessionInput toInput(SaveSessionRequest r) {
        return new SessionManagementService.SessionInput(r.doctorId(), r.date(), r.startTime(), r.endTime(),
                r.type(), r.roomId(), r.maxPatients(), r.minutesPerPatient(), r.fee());
    }
}

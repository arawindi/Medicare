package com.medichannel.controller;

import com.medichannel.service.ReceptionService;
import jakarta.servlet.http.HttpServletRequest;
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
@RequestMapping("/api/manager/reception")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MANAGER')")
public class ReceptionController {
    private final ReceptionService receptionService;
    public record PaymentRequest(@NotBlank String status, String method) {}
    public record WalkInRequest(@NotNull Long sessionId, @NotBlank @Size(min = 3, max = 100) String fullName,
                                @NotBlank String phone, @NotBlank String nic) {}

    @GetMapping("/appointments")
    public ResponseEntity<List<Map<String, Object>>> today(@RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(receptionService.listToday(q));
    }

    @PostMapping("/appointments/{id}/check-in")
    public ResponseEntity<Void> checkIn(@PathVariable Long id) {
        receptionService.checkIn(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/appointments/{id}/payment")
    public ResponseEntity<Void> payment(@PathVariable Long id, @Valid @RequestBody PaymentRequest req) {
        receptionService.recordPayment(id, req.status(), req.method());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/walk-in-sessions")
    public ResponseEntity<List<Map<String, Object>>> walkInSessions() {
        return ResponseEntity.ok(receptionService.listWalkInSessions());
    }

    @PostMapping("/walk-in")
    public ResponseEntity<?> walkIn(@Valid @RequestBody WalkInRequest req, Authentication authentication,
                                    HttpServletRequest request) {
        Long managerId = Long.parseLong(authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(receptionService.bookWalkIn(managerId,
                request.getRemoteAddr(), req.sessionId(), req.fullName(), req.phone(), req.nic()));
    }
}

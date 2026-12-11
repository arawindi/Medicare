package com.medichannel.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medichannel.service.DoctorConsultationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class RealtimeConsultationController {
    private final DoctorConsultationService consultationService;
    private final ObjectMapper objectMapper;

    public record CompleteConsultationRequest(@NotBlank String diagnosis, @NotBlank String advice, JsonNode prescription) {}
    public record ChatPayload(@NotBlank @Size(max = 1000) String text) {}
    public record TypingPayload(Boolean typing) {}

    @PostMapping("/api/doctor/sessions/{sessionId}/call-next")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> callNext(Authentication authentication, @PathVariable Long sessionId) {
        return ResponseEntity.ok(consultationService.callNextPatient(Long.parseLong(authentication.getName()), sessionId));
    }

    @PostMapping("/api/doctor/appointments/{appointmentId}/complete")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> completeAppointment(Authentication authentication, @PathVariable Long appointmentId,
            @RequestBody(required = false) CompleteConsultationRequest req) {
        String prescription = req == null || req.prescription() == null ? null : req.prescription().toString();
        consultationService.completeAppointment(Long.parseLong(authentication.getName()), appointmentId,
                req == null ? null : req.diagnosis(), req == null ? null : req.advice(), prescription);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/doctor/appointments/{appointmentId}/no-show")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> markNoShow(Authentication authentication, @PathVariable Long appointmentId) {
        consultationService.markNoShow(Long.parseLong(authentication.getName()), appointmentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping({"/api/consultations/{appointmentId}", "/api/doctor/consultations/{appointmentId}"})
    @PreAuthorize("hasAnyRole('CUSTOMER', 'DOCTOR')")
    public ResponseEntity<?> getConsultation(Authentication authentication, @PathVariable Long appointmentId,
            HttpServletRequest request) {
        Long userId = Long.parseLong(authentication.getName());
        if (authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_DOCTOR"))) {
            return ResponseEntity.ok(consultationService.getDoctorConsultation(userId, appointmentId, request.getRemoteAddr()));
        }
        return ResponseEntity.ok(consultationService.getConsultation(userId, appointmentId, request.getRemoteAddr()));
    }

    @PostMapping("/api/doctor/consultations/{appointmentId}/messages")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> sendDoctorMessage(Authentication authentication, @PathVariable Long appointmentId,
            @Valid @RequestBody ChatPayload payload) {
        return ResponseEntity.ok(consultationService.sendChatMessage(
                Long.parseLong(authentication.getName()), appointmentId, payload.text()));
    }

    @PostMapping("/api/doctor/consultations/{appointmentId}/end")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> endOnlineConsultation(Authentication authentication, @PathVariable Long appointmentId,
            @Valid @RequestBody CompleteConsultationRequest req) {
        String prescription = req.prescription() == null ? "[]" : req.prescription().toString();
        consultationService.completeAppointment(Long.parseLong(authentication.getName()), appointmentId,
                req.diagnosis(), req.advice(), prescription);
        return ResponseEntity.noContent().build();
    }

    @MessageMapping("/consultations/{appointmentId}/send")
    public void handleChatMessage(@DestinationVariable Long appointmentId, @Valid @Payload ChatPayload payload, Principal principal) {
        if (principal == null) throw new org.springframework.security.access.AccessDeniedException("Authentication required");
        consultationService.sendChatMessage(Long.parseLong(principal.getName()), appointmentId, payload.text());
    }

    @MessageMapping("/consultations/{appointmentId}/typing")
    public void handleTyping(@DestinationVariable Long appointmentId, @Payload(required = false) TypingPayload payload, Principal principal) {
        if (principal == null) throw new org.springframework.security.access.AccessDeniedException("Authentication required");
        consultationService.sendTyping(Long.parseLong(principal.getName()), appointmentId, payload != null && Boolean.TRUE.equals(payload.typing()));
    }
}

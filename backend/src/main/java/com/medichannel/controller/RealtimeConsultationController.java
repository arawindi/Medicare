package com.medichannel.controller;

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
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class RealtimeConsultationController {

    private final DoctorConsultationService consultationService;
    private final SimpMessagingTemplate messagingTemplate;

    public record CompleteConsultationRequest(
            @NotBlank String diagnosis,
            @NotBlank String advice,
            @NotBlank String prescription
    ) {}

    public record ChatPayload(
            @NotBlank @Size(max = 1000) String content
    ) {}

    @PostMapping("/api/doctor/sessions/{sessionId}/call-next")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity> callNext(
            Authentication authentication, @PathVariable Long sessionId) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(consultationService.callNextPatient(userId, sessionId));
    }

    @PostMapping("/api/doctor/appointments/{appointmentId}/complete")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<Void> completeConsultation(
            Authentication authentication,
            @PathVariable Long appointmentId,
            @Valid @RequestBody CompleteConsultationRequest req) {
        Long userId = Long.parseLong(authentication.getName());
        consultationService.saveConsultationAndComplete(
                userId, appointmentId, req.diagnosis(), req.advice(), req.prescription());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/consultations/{appointmentId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'DOCTOR')")
    public ResponseEntity> getConsultation(
            Authentication authentication,
            @PathVariable Long appointmentId,
            HttpServletRequest request) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(
                consultationService.getConsultationRecord(userId, appointmentId, request.getRemoteAddr()));
    }

    // STOMP endpoint: /app/consultations/{appointmentId}/chat
    @MessageMapping("/consultations/{appointmentId}/chat")
    public void handleChatMessage(
            @DestinationVariable Long appointmentId,
            @Payload ChatPayload payload,
            Principal principal) {
        if (principal instanceof Authentication auth) {
            Long userId = Long.parseLong(auth.getName());
            String role = auth.getAuthorities().iterator().next().getAuthority().replace("ROLE_", "");
            consultationService.sendChatMessage(userId, role, appointmentId, payload.content());
        }
    }

    // STOMP endpoint: /app/consultations/{appointmentId}/typing
    @MessageMapping("/consultations/{appointmentId}/typing")
    public void handleTyping(
            @DestinationVariable Long appointmentId,
            @Payload Map<String, Object> typingState,
            Principal principal) {
        if (principal instanceof Authentication auth) {
            messagingTemplate.convertAndSend(
                    "/topic/consultations/" + appointmentId + "/typing",
                    Map.of("userId", auth.getName(), "typing", typingState.getOrDefault("typing", false))
            );
        }
    }
}
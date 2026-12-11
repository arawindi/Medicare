package com.medichannel.controller;

import com.medichannel.entity.User;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.WebSocketTicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class WebSocketTicketController {
    private final WebSocketTicketService ticketService;
    private final UserRepository userRepository;

    @PostMapping("/api/ws-ticket")
    public ResponseEntity<?> createTicket(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        User user = userRepository.findById(userId).orElseThrow();
        return ResponseEntity.ok(Map.of("ticket", ticketService.issue(userId, user.getRole().name())));
    }
}

package com.medichannel.security;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class WebSocketTicketService {
    public record TicketPrincipal(Long userId, String role, Instant expiresAt) {}
    private final SecureRandom random = new SecureRandom();
    private final Map<String, TicketPrincipal> tickets = new ConcurrentHashMap<>();

    public String issue(Long userId, String role) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String ticket = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tickets.put(ticket, new TicketPrincipal(userId, role, Instant.now().plusSeconds(30)));
        purgeExpired();
        return ticket;
    }

    /** Consumes exactly once; null means missing, expired or replayed ticket. */
    public TicketPrincipal consume(String ticket) {
        if (ticket == null || ticket.isBlank()) return null;
        TicketPrincipal value = tickets.remove(ticket);
        if (value == null || Instant.now().isAfter(value.expiresAt())) return null;
        return value;
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        tickets.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
    }
}

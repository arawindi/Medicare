package com.medichannel.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final JdbcTemplate jdbcTemplate;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public void notifyUser(Long userId, String type, Long sessionId, Long appointmentId, String message) {
        Long id = jdbcTemplate.queryForObject(
                "insert into notifications (user_id, type, session_id, appointment_id, message) " +
                "values (?, ?::notification_type, ?, ?, ?) returning id",
                Long.class, userId, type, sessionId, appointmentId, message);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", id);
        payload.put("type", clientType(type));
        payload.put("message", message);
        payload.put("createdAt", Instant.now().toString());
        messagingTemplate.convertAndSendToUser(String.valueOf(userId), "/queue/notifications", payload);
    }
    private String clientType(String databaseType) {
        return switch (databaseType) {
            case "SESSION_DELAYED" -> "DELAYED";
            case "SESSION_CANCELLED" -> "CANCELLED";
            default -> databaseType;
        };
    }
}

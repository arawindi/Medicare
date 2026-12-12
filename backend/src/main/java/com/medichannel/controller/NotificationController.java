package com.medichannel.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class NotificationController {
    private final JdbcTemplate jdbcTemplate;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list(Authentication auth) {
        Long userId = Long.parseLong(auth.getName());
        List<Map<String, Object>> rows = jdbcTemplate.query(
                "select id, type::text as type, message, created_at, (read_at is not null) as is_read " +
                "from notifications where user_id = ? order by created_at desc limit 100",
                (rs, n) -> Map.of("id", rs.getLong("id"), "type", clientType(rs.getString("type")),
                        "message", rs.getString("message"), "createdAt", rs.getTimestamp("created_at").toInstant().toString(),
                        "read", rs.getBoolean("is_read")), userId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount(Authentication auth) {
        Long count = jdbcTemplate.queryForObject("select count(*) from notifications where user_id = ? and read_at is null",
                Long.class, Long.parseLong(auth.getName()));
        return ResponseEntity.ok(Map.of("count", count == null ? 0L : count));
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Authentication auth) {
        jdbcTemplate.update("update notifications set read_at = now() where user_id = ? and read_at is null",
                Long.parseLong(auth.getName()));
        return ResponseEntity.noContent().build();
    }
    private String clientType(String databaseType) {
        return switch (databaseType) {
            case "SESSION_DELAYED" -> "DELAYED";
            case "SESSION_CANCELLED" -> "CANCELLED";
            default -> databaseType;
        };
    }
}

package com.medichannel.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditLogService {
    private final JdbcTemplate jdbcTemplate;

    @Transactional
    public void record(Long actorId, String action, String targetType, String targetId, String ipAddress) {
        jdbcTemplate.update(
                "insert into audit_logs (actor_id, action, target_type, target_id, ip_address, details) " +
                "values (?, ?, ?, ?, cast(? as inet), '{}'::jsonb)",
                actorId, action, targetType, targetId, normaliseIp(ipAddress));
    }

    private String normaliseIp(String ip) {
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip)) return null;
        String first = ip.split(",")[0].trim();
        return first.length() <= 64 ? first : null;
    }
}

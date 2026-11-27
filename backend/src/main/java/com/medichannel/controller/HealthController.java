package com.medichannel.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    @GetMapping
    public ResponseEntity> health() {
        ZoneId colombo = ZoneId.of("Asia/Colombo");
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "timezone", colombo.getId(),
                "timestamp", ZonedDateTime.now(colombo).toString()
        ));
    }
}
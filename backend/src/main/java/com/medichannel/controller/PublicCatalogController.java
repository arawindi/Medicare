package com.medichannel.controller;

import com.medichannel.entity.Doctor;
import com.medichannel.entity.Session;
import com.medichannel.entity.Specialisation;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.DoctorRepository;
import com.medichannel.repository.SessionRepository;
import com.medichannel.repository.SpecialisationRepository;
import com.medichannel.service.SessionManagementService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PublicCatalogController {
    private final DoctorRepository doctorRepository;
    private final SessionRepository sessionRepository;
    private final SpecialisationRepository specialisationRepository;
    private final SessionManagementService sessionService;
    private final JdbcTemplate jdbcTemplate;

    @GetMapping("/specialisations")
    @Cacheable("specialisations")
    public ResponseEntity<List<Map<String, Object>>> getSpecialisations() {
        return ResponseEntity.ok(specialisationRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(s -> Map.<String, Object>of("id", s.getId(), "name", s.getName())).toList());
    }

    @GetMapping("/doctors")
    @Cacheable(value = "doctors", key = "#name + ':' + #specialisation + ':' + #date + ':' + #type")
    public ResponseEntity<List<Map<String, Object>>> searchDoctors(
            @RequestParam(defaultValue = "") String name,
            @RequestParam(defaultValue = "") String specialisation,
            @RequestParam(defaultValue = "") String date,
            @RequestParam(defaultValue = "") String type) {
        List<Map<String, Object>> result = doctorRepository.findByPublicProfileTrue().stream()
                .filter(d -> name.isBlank() || d.getUser().getFullName().toLowerCase(Locale.ROOT).contains(name.toLowerCase(Locale.ROOT)))
                .filter(d -> specialisation.isBlank() || String.valueOf(d.getSpecialisationId()).equals(specialisation)
                        || specialisationName(d.getSpecialisationId()).equalsIgnoreCase(specialisation))
                .map(d -> doctorDto(d, date, type))
                .filter(d -> (date.isBlank() && type.isBlank()) || !((List<?>) d.get("sessions")).isEmpty())
                .toList();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/doctors/{id}")
    public ResponseEntity<Map<String, Object>> getDoctor(@PathVariable Long id) {
        Doctor doctor = doctorRepository.findById(id).filter(Doctor::isPublicProfile)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        return ResponseEntity.ok(doctorDto(doctor, "", ""));
    }

    @GetMapping("/sessions/{id}")
    public ResponseEntity<Map<String, Object>> getSession(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.getPublicSession(id));
    }

    @GetMapping("/notices")
    public ResponseEntity<List<Map<String, Object>>> getNotices() {
        List<Map<String, Object>> notices = jdbcTemplate.query(
                "select id, title, body, published_at from notices where is_published = true " +
                "and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) " +
                "order by published_at desc",
                (rs, rowNum) -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", rs.getLong("id"));
                    item.put("title", rs.getString("title"));
                    item.put("body", rs.getString("body"));
                    item.put("message", rs.getString("body"));
                    item.put("publishedAt", rs.getTimestamp("published_at") == null ? null : rs.getTimestamp("published_at").toInstant().toString());
                    return item;
                });
        return ResponseEntity.ok(notices);
    }

    private Map<String, Object> doctorDto(Doctor doctor, String date, String type) {
        List<Map<String, Object>> sessions = sessionRepository.findByDoctor_IdOrderByStartsAtAsc(doctor.getId()).stream()
                .filter(s -> date.isBlank() || s.getSessionDate().toString().equals(date))
                .filter(s -> type.isBlank() || s.getSessionType().name().equalsIgnoreCase(type))
                .filter(s -> s.getStatus() == com.medichannel.entity.SessionStatus.OPEN
                        || s.getStatus() == com.medichannel.entity.SessionStatus.SCHEDULED
                        || s.getStatus() == com.medichannel.entity.SessionStatus.IN_PROGRESS)
                .map(s -> sessionService.toSessionDto(s, false)).toList();
        BigDecimal fee = sessions.stream().map(s -> (BigDecimal) s.get("fee")).min(BigDecimal::compareTo).orElse(doctor.getDefaultFeeLkr());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", doctor.getId());
        result.put("fullName", doctor.getUser().getFullName());
        result.put("specialisation", specialisationName(doctor.getSpecialisationId()));
        result.put("specialisationId", doctor.getSpecialisationId());
        result.put("qualifications", doctor.getQualifications());
        result.put("slmcNumber", doctor.getSlmcNumber());
        result.put("fee", fee);
        result.put("bio", doctor.getBio());
        result.put("sessions", sessions);
        return result;
    }

    private String specialisationName(Long id) {
        return jdbcTemplate.query("select name from specialisations where id = ?", rs -> rs.next() ? rs.getString(1) : "", id);
    }
}

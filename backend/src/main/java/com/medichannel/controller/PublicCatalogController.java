package com.medichannel.controller;

import com.medichannel.entity.Doctor;
import com.medichannel.entity.Session;
import com.medichannel.repository.DoctorRepository;
import com.medichannel.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicCatalogController {

    private final DoctorRepository doctorRepository;
    private final SessionRepository sessionRepository;

    @GetMapping("/doctors")
    @Cacheable(value = "doctors")
    public ResponseEntity<List>> getPublicDoctors() {
        List> doctors = doctorRepository.findAll().stream()
                .map((Doctor d) -> Map.<String, Object>of(
                        "id", d.getId(),
                        "fullName", d.getUser().getFullName(),
                        "specialisationId", d.getSpecialisationId(),
                        "slmcNumber", d.getSlmcNumber(),
                        "qualifications", d.getQualifications(),
                        "fee", d.getFee(),
                        "bio", d.getBio() != null ? d.getBio() : ""
                ))
                .toList();
        return ResponseEntity.ok(doctors);
    }

    @GetMapping("/sessions")
    @Cacheable(value = "sessions")
    public ResponseEntity<List>> getPublicSessions() {
        List> sessions = sessionRepository.findAll().stream()
                .map((Session s) -> Map.<String, Object>of(
                        "id", s.getId(),
                        "doctorId", s.getDoctorId(),
                        "sessionDate", s.getSessionDate().toString(),
                        "startTime", s.getStartTime().toString(),
                        "endTime", s.getEndTime().toString(),
                        "sessionType", s.getSessionType().name(),
                        "maxPatients", s.getMaxPatients(),
                        "nowServing", s.getNowServing(),
                        "fee", s.getFee(),
                        "status", s.getStatus().name()
                ))
                .toList();
        return ResponseEntity.ok(sessions);
    }
}
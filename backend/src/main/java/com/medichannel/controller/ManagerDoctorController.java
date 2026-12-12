package com.medichannel.controller;

import com.medichannel.entity.Doctor;
import com.medichannel.entity.Role;
import com.medichannel.entity.Specialisation;
import com.medichannel.entity.User;
import com.medichannel.exception.BusinessRuleException;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.DoctorRepository;
import com.medichannel.repository.SpecialisationRepository;
import com.medichannel.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.CacheManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager/doctors")
@Transactional(readOnly = true)
@RequiredArgsConstructor
@PreAuthorize("hasRole('MANAGER')")
public class ManagerDoctorController {
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final SpecialisationRepository specialisationRepository;
    private final CacheManager cacheManager;

    public record DoctorProfileRequest(Long userId, @NotBlank @Size(min = 3, max = 100) String fullName,
            @NotBlank @Size(min = 3, max = 30) String slmcNumber, @NotNull Long specialisationId,
            @NotBlank @Size(min = 2, max = 200) String qualifications,
            @NotNull @DecimalMin("0.00") BigDecimal fee, @Size(max = 1000) String bio) {}

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list() {
        return ResponseEntity.ok(doctorRepository.findAll().stream().map(this::dto).toList());
    }

    @GetMapping("/unlinked-accounts")
    public ResponseEntity<List<Map<String, Object>>> unlinkedAccounts() {
        return ResponseEntity.ok(userRepository.findUnlinkedAccountsByRole(Role.DOCTOR).stream().map(u -> Map.<String, Object>of(
                "id", u.getId(), "fullName", u.getFullName())).toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> get(@PathVariable Long id) {
        Doctor doctor = doctorRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found"));
        return ResponseEntity.ok(dto(doctor));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@Valid @RequestBody DoctorProfileRequest request) {
        if (request.userId() == null) throw new BusinessRuleException("Select the doctor login account created by the ADMIN first");
        User user = userRepository.findById(request.userId()).orElseThrow(() -> new ResourceNotFoundException("Doctor login account not found"));
        if (user.getRole() != Role.DOCTOR) throw new BusinessRuleException("The selected login account is not a DOCTOR account");
        if (!user.isActive()) throw new BusinessRuleException("The selected doctor login account is inactive");
        if (doctorRepository.findByUser_Id(user.getId()).isPresent()) throw new ConflictException("This login account already has a doctor profile");
        Specialisation specialisation = activeSpecialisation(request.specialisationId());
        String slmc = clean(request.slmcNumber()).toUpperCase(java.util.Locale.ROOT);
        if (doctorRepository.existsBySlmcNumber(slmc)) throw new ConflictException("This SLMC registration number is already registered");
        user.setFullName(clean(request.fullName()));
        userRepository.save(user);
        Doctor doctor = Doctor.builder().user(user).specialisationId(specialisation.getId()).slmcNumber(slmc)
                .qualifications(clean(request.qualifications())).defaultFeeLkr(request.fee())
                .bio(cleanNullable(request.bio())).publicProfile(true).build();
        try {
            Doctor saved = doctorRepository.saveAndFlush(doctor);
            evictDoctors();
            return ResponseEntity.status(HttpStatus.CREATED).body(dto(saved));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("The SLMC number or doctor account is already linked to a profile");
        }
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody DoctorProfileRequest request) {
        Doctor doctor = doctorRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found"));
        Specialisation specialisation = activeSpecialisation(request.specialisationId());
        String slmc = clean(request.slmcNumber()).toUpperCase(java.util.Locale.ROOT);
        if (doctorRepository.existsBySlmcNumberAndIdNot(slmc, id)) throw new ConflictException("This SLMC registration number is already registered");
        doctor.getUser().setFullName(clean(request.fullName()));
        userRepository.save(doctor.getUser());
        doctor.setSlmcNumber(slmc);
        doctor.setSpecialisationId(specialisation.getId());
        doctor.setQualifications(clean(request.qualifications()));
        doctor.setDefaultFeeLkr(request.fee());
        doctor.setBio(cleanNullable(request.bio()));
        try {
            Doctor saved = doctorRepository.saveAndFlush(doctor);
            evictDoctors();
            return ResponseEntity.ok(dto(saved));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("The SLMC number is already registered");
        }
    }

    private Specialisation activeSpecialisation(Long id) {
        return specialisationRepository.findById(id).filter(Specialisation::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active specialisation not found"));
    }
    private Map<String, Object> dto(Doctor doctor) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", doctor.getId()); row.put("userId", doctor.getUser().getId());
        row.put("fullName", doctor.getUser().getFullName()); row.put("slmcNumber", doctor.getSlmcNumber());
        row.put("specialisationId", doctor.getSpecialisationId());
        row.put("specialisationName", specialisationRepository.findById(doctor.getSpecialisationId()).map(Specialisation::getName).orElse(""));
        row.put("qualifications", doctor.getQualifications()); row.put("fee", doctor.getDefaultFeeLkr());
        row.put("bio", doctor.getBio()); row.put("publicProfile", doctor.isPublicProfile());
        return row;
    }
    private String clean(String value) { return value == null ? "" : value.trim(); }
    private String cleanNullable(String value) { return value == null || value.isBlank() ? null : value.trim(); }
    private void evictDoctors() { var c = cacheManager.getCache("doctors"); if (c != null) c.clear(); }
}

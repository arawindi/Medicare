package com.medichannel.controller;

import com.medichannel.entity.Patient;
import com.medichannel.entity.User;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.PatientRepository;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.HmacHashService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/patients/me")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class PatientProfileController {
    private final UserRepository users;
    private final PatientRepository patients;
    private final HmacHashService hashes;

    public record UpdateProfile(
        @NotBlank @Size(min=2,max=100) String fullName,
        @NotBlank @Pattern(regexp="^07\\d{8}$") String phone,
        @NotBlank @Email String email,
        @NotBlank @Size(max=500) String address
    ) {}

    @GetMapping
    @Transactional(readOnly=true)
    public ResponseEntity<Map<String,Object>> get(Authentication auth) {
        return ResponseEntity.ok(toDto(patient(auth)));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<Map<String,Object>> update(Authentication auth, @Valid @RequestBody UpdateProfile req) {
        Patient patient = patient(auth);
        User user = patient.getUser();
        String email = req.email().trim().toLowerCase(java.util.Locale.ROOT);
        byte[] digest = hashes.hash(email);
        if (!java.util.Arrays.equals(digest, user.getEmailHash()) && users.existsByEmailHash(digest)) {
            throw new ConflictException("Email address is already registered");
        }
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setEmailHash(digest);
        user.setPhone(req.phone().trim());
        user.setAddress(req.address().trim());
        users.saveAndFlush(user);
        return ResponseEntity.ok(toDto(patient));
    }

    private Patient patient(Authentication auth) {
        return patients.findById(Long.parseLong(auth.getName()))
            .orElseThrow(() -> new ResourceNotFoundException("Patient record not found"));
    }

    private Map<String,Object> toDto(Patient patient) {
        User user = patient.getUser();
        Map<String,Object> dto = new LinkedHashMap<>();
        dto.put("fullName", user.getFullName());
        dto.put("email", user.getEmail());
        dto.put("phone", user.getPhone());
        dto.put("address", user.getAddress());
        dto.put("nic", user.getNic());
        dto.put("dateOfBirth", user.getDateOfBirth());
        dto.put("gender", patient.getGender());
        return dto;
    }
}

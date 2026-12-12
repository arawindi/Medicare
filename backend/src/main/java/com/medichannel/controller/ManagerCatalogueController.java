package com.medichannel.controller;

import com.medichannel.entity.Room;
import com.medichannel.entity.Specialisation;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.RoomRepository;
import com.medichannel.repository.SpecialisationRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.CacheManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MANAGER')")
public class ManagerCatalogueController {
    private final SpecialisationRepository specialisationRepository;
    private final RoomRepository roomRepository;
    private final CacheManager cacheManager;

    public record CatalogueRequest(@NotBlank String name, String description) {}

    @GetMapping("/specialisations")
    public ResponseEntity<List<Map<String, Object>>> specialisations() {
        return ResponseEntity.ok(specialisationRepository.findAll().stream().map(s -> item(s.getId(), s.getName(), s.getDescription(), s.isActive())).toList());
    }

    @PostMapping("/specialisations")
    public ResponseEntity<?> createSpecialisation(@Valid @RequestBody CatalogueRequest request) {
        Specialisation item = Specialisation.builder().name(clean(request.name())).description(cleanNullable(request.description())).active(true).build();
        try {
            Specialisation saved = specialisationRepository.saveAndFlush(item);
            evict("specialisations", "doctors");
            return ResponseEntity.status(HttpStatus.CREATED).body(item(saved.getId(), saved.getName(), saved.getDescription(), saved.isActive()));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A specialisation with this name already exists");
        }
    }

    @PutMapping("/specialisations/{id}")
    public ResponseEntity<?> updateSpecialisation(@PathVariable Long id, @Valid @RequestBody CatalogueRequest request) {
        Specialisation item = specialisationRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Specialisation not found"));
        item.setName(clean(request.name()));
        item.setDescription(cleanNullable(request.description()));
        try {
            Specialisation saved = specialisationRepository.saveAndFlush(item);
            evict("specialisations", "doctors");
            return ResponseEntity.ok(item(saved.getId(), saved.getName(), saved.getDescription(), saved.isActive()));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A specialisation with this name already exists");
        }
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<Map<String, Object>>> rooms() {
        return ResponseEntity.ok(roomRepository.findAll().stream().map(r -> item(r.getId(), r.getName(), r.getLocation(), r.isActive())).toList());
    }

    @PostMapping("/rooms")
    public ResponseEntity<?> createRoom(@Valid @RequestBody CatalogueRequest request) {
        Room room = Room.builder().name(clean(request.name())).location(cleanNullable(request.description())).active(true).build();
        try {
            Room saved = roomRepository.saveAndFlush(room);
            evict("sessions", "publicSessions", "sessionDetails");
            return ResponseEntity.status(HttpStatus.CREATED).body(item(saved.getId(), saved.getName(), saved.getLocation(), saved.isActive()));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A room with this name already exists");
        }
    }

    @PutMapping("/rooms/{id}")
    public ResponseEntity<?> updateRoom(@PathVariable Long id, @Valid @RequestBody CatalogueRequest request) {
        Room room = roomRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        room.setName(clean(request.name()));
        room.setLocation(cleanNullable(request.description()));
        try {
            Room saved = roomRepository.saveAndFlush(room);
            evict("sessions", "publicSessions", "sessionDetails");
            return ResponseEntity.ok(item(saved.getId(), saved.getName(), saved.getLocation(), saved.isActive()));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A room with this name already exists");
        }
    }

    private Map<String, Object> item(Long id, String name, String description, boolean active) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id); result.put("name", name); result.put("description", description); result.put("active", active);
        return result;
    }
    private String clean(String v) { return v.trim(); }
    private String cleanNullable(String v) { return v == null || v.isBlank() ? null : v.trim(); }
    private void evict(String... names) { for (String name : names) { var c = cacheManager.getCache(name); if (c != null) c.clear(); } }
}

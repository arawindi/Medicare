package com.medichannel.controller;

import com.medichannel.exception.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager/notices")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
public class ManagerNoticesController {
    private final JdbcTemplate jdbc;

    public record NoticeInput(@NotBlank @Size(max=160) String title,
                              @NotBlank @Size(max=5000) String message) {}
    public record StatusInput(@NotBlank String status) {}

    @GetMapping
    @Transactional(readOnly=true)
    public List<Map<String,Object>> list() {
        return jdbc.queryForList("select id,title,body as message, " +
            "case when is_published then 'PUBLISHED' else 'HIDDEN' end as status, " +
            "published_at as \"publishedAt\" from notices order by created_at desc, id desc");
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Map<String,Object>> create(Authentication auth, @Valid @RequestBody NoticeInput req) {
        Long id=jdbc.queryForObject(
            "insert into notices(title,body,is_published,published_at,created_by) " +
            "values (?, ?, true, current_timestamp, ?) returning id",
            Long.class,req.title().trim(),req.message().trim(),Long.parseLong(auth.getName()));
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id",id));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable Long id, @Valid @RequestBody NoticeInput req) {
        int count=jdbc.update("update notices set title=?,body=? where id=?",
            req.title().trim(),req.message().trim(),id);
        if(count==0)throw new ResourceNotFoundException("Notice not found");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/status")
    @Transactional
    public ResponseEntity<Void> status(@PathVariable Long id,@Valid @RequestBody StatusInput req){
        if(!List.of("PUBLISHED","HIDDEN").contains(req.status()))
            throw new IllegalArgumentException("Invalid notice status");
        boolean show="PUBLISHED".equals(req.status());
        int count=jdbc.update("update notices set is_published=?, published_at=case when ? then coalesce(published_at,current_timestamp) else published_at end where id=?",
            show,show,id);
        if(count==0)throw new ResourceNotFoundException("Notice not found");
        return ResponseEntity.noContent().build();
    }
}

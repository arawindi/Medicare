package com.medichannel.controller;

import com.medichannel.entity.Doctor;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.DoctorRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/manager/feedback")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
public class ManagerFeedbackController {
    private final JdbcTemplate jdbc;
    private final DoctorRepository doctors;

    public record StatusInput(@NotBlank String status){}

    @GetMapping
    @Transactional(readOnly=true)
    public List<Map<String,Object>> list(){
        return jdbc.queryForList("select id,doctor_id,rating,status::text as status,created_at from feedback "+
            "order by created_at desc,id desc limit 300")
            .stream().map(row->{
                Map<String,Object> out=new LinkedHashMap<>();
                Long doctorId=((Number)row.get("doctor_id")).longValue();
                String doctorName=doctors.findById(doctorId).map(d->d.getUser().getFullName())
                    .orElse("Doctor #"+doctorId);
                out.put("id",row.get("id"));
                out.put("doctorName",doctorName);
                out.put("rating",row.get("rating"));
                out.put("comment",null); // Health-related comments are never exposed to managers.
                out.put("createdAt",row.get("created_at"));
                out.put("status",row.get("status"));
                return out;
            }).toList();
    }

    @PostMapping("/{id}/status")
    @Transactional
    public ResponseEntity<Void> moderate(Authentication auth,@PathVariable Long id,@Valid @RequestBody StatusInput req){
        if(!List.of("APPROVED","HIDDEN").contains(req.status()))
            throw new IllegalArgumentException("Invalid feedback status");
        int changed=jdbc.update("update feedback set status=cast(? as feedback_status),moderated_by=?,moderated_at=now() where id=?",
            req.status(),Long.parseLong(auth.getName()),id);
        if(changed==0)throw new ResourceNotFoundException("Feedback not found");
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> remove(Authentication auth,@PathVariable Long id){
        int changed=jdbc.update("delete from feedback where id=?",id);
        if(changed==0)throw new ResourceNotFoundException("Feedback not found");
        return ResponseEntity.noContent().build();
    }
}

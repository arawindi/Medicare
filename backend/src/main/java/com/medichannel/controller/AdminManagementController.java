package com.medichannel.controller;

import com.medichannel.entity.Role;
import com.medichannel.entity.User;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.UserRepository;
import com.medichannel.security.HmacHashService;
import com.medichannel.service.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminManagementController {
    private final UserRepository users;
    private final HmacHashService hashes;
    private final PasswordEncoder encoder;
    private final AuditLogService audit;
    private final JdbcTemplate jdbc;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

    public record StaffCreate(@NotBlank @Size(min=2,max=100) String fullName,
                              @NotBlank @Email String email,
                              @NotNull Role role) {}
    public record ActiveRequest(boolean active) {}

    @GetMapping("/users")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> listUsers(Authentication auth,
                                @RequestParam(defaultValue="") String q,
                                @RequestParam(defaultValue="") String role) {
        String search=q.trim().toLowerCase(Locale.ROOT);
        return users.findAll().stream().filter(u -> role.isBlank() || u.getRole().name().equals(role))
            .filter(u -> search.isEmpty() || u.getFullName().toLowerCase(Locale.ROOT).contains(search) ||
                u.getEmail().toLowerCase(Locale.ROOT).contains(search))
            .limit(500).map(u -> userDto(u, Long.parseLong(auth.getName()))).toList();
    }

    @PostMapping("/users")
    @Transactional
    public ResponseEntity<Map<String,Object>> createStaff(Authentication auth,@Valid @RequestBody StaffCreate req) {
        if(req.role()!=Role.DOCTOR && req.role()!=Role.MANAGER)
            throw new IllegalArgumentException("Only doctor or manager accounts can be created here");
        String email=req.email().trim().toLowerCase(Locale.ROOT);
        byte[] digest=hashes.hash(email);
        if(users.existsByEmailHash(digest))throw new ConflictException("Email is already registered");
        String temporaryPassword=newPassword();
        User user=User.builder().fullName(req.fullName().trim()).email(email).emailHash(digest)
            .passwordHash(encoder.encode(temporaryPassword)).role(req.role()).active(true)
            .mustChangePassword(true).failedLoginAttempts((short)0).build();
        User saved=users.saveAndFlush(user);
        audit.record(Long.parseLong(auth.getName()),"USER_CREATED","USER",saved.getId().toString(),null);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id",saved.getId(),"temporaryPassword",temporaryPassword));
    }

    @PostMapping("/users/{id}/active")
    @Transactional
    public ResponseEntity<Void> setActive(Authentication auth,@PathVariable Long id,@RequestBody ActiveRequest req) {
        Long actor=Long.parseLong(auth.getName());
        if(actor.equals(id))throw new ConflictException("Cannot change your own active status");
        User user=users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if(user.getRole()==Role.ADMIN)throw new ConflictException("Another administrator cannot be disabled here");
        user.setActive(req.active());
        if(!req.active())user.setLockedUntil(java.time.Instant.now().plusSeconds(60L*60*24*365*100));
        else {user.setLockedUntil(null);user.setFailedLoginAttempts((short)0);}
        users.save(user);
        audit.record(actor,req.active()?"USER_ENABLED":"USER_DISABLED","USER",id.toString(),null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/users/{id}/reset-password")
    @Transactional
    public Map<String,Object> resetPassword(Authentication auth,@PathVariable Long id) {
        User user=users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if(user.getRole()!=Role.DOCTOR && user.getRole()!=Role.MANAGER)
            throw new ConflictException("Only doctor/manager credentials can be reset here");
        String password=newPassword();
        user.setPasswordHash(encoder.encode(password));
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts((short)0);
        user.setLockedUntil(null);
        users.save(user);
        audit.record(Long.parseLong(auth.getName()),"PASSWORD_RESET","USER",id.toString(),null);
        return Map.of("temporaryPassword",password);
    }

    @GetMapping("/dashboard")
    @Transactional(readOnly=true)
    public Map<String,Object> dashboard() {
        Map<String,Long> byRole=new LinkedHashMap<>();
        for(Role role : Role.values())byRole.put(role.name(),users.count()==0?0L:users.findAll().stream().filter(u->u.getRole()==role).count());
        long active=jdbc.queryForObject("select count(*) from users where is_active",Long.class);
        long inactive=jdbc.queryForObject("select count(*) from users where not is_active",Long.class);
        long successful=jdbc.queryForObject("select count(*) from audit_logs where action in ('LOGIN','LOGIN_SUCCEEDED') and (occurred_at at time zone 'Asia/Colombo')::date=(now() at time zone 'Asia/Colombo')::date",Long.class);
        long failed=jdbc.queryForObject("select count(*) from audit_logs where action='LOGIN_FAILED' and (occurred_at at time zone 'Asia/Colombo')::date=(now() at time zone 'Asia/Colombo')::date",Long.class);
        return Map.of("stats",Map.of("usersByRole",byRole,"activeUsers",active,"inactiveUsers",inactive,
            "loginsToday",successful,"failedLoginsToday",failed),
            "recentActivity",listAudit("").stream().limit(20).toList());
    }

    @GetMapping("/audit")
    @Transactional(readOnly=true)
    public List<Map<String,Object>> listAudit(@RequestParam(defaultValue="") String action) {
        String sql="select id,actor_id,action,target_type,target_id,ip_address::text as ip,occurred_at from audit_logs ";
        if(!action.isBlank())sql+="where action=? ";
        sql+="order by occurred_at desc,id desc limit 300";
        List<Map<String,Object>> rows=action.isBlank()?jdbc.queryForList(sql):jdbc.queryForList(sql,action);
        return rows.stream().map(m->{
            Map<String,Object> item=new LinkedHashMap<>();
            item.put("id",m.get("id"));item.put("time",m.get("occurred_at"));
            item.put("user",m.get("actor_id")==null?"System":"User #"+m.get("actor_id"));
            item.put("action",m.get("action"));
            item.put("summary",String.valueOf(m.get("target_type"))+" #"+String.valueOf(m.get("target_id")));
            item.put("ip",m.get("ip"));
            return item;
        }).toList();
    }

    private static String newPassword() {
        StringBuilder result=new StringBuilder("A9!");
        for(int i=0;i<20;i++)result.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        return result.toString();
    }

    private static Map<String,Object> userDto(User u,long selfId){
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("id",u.getId());result.put("fullName",u.getFullName());
        result.put("email",u.getEmail());result.put("role",u.getRole().name());
        result.put("active",u.isActive());result.put("mustChangePassword",u.isMustChangePassword());
        result.put("lastLoginAt",u.getLastLoginAt());
        result.put("isSelf",u.getId()==selfId);
        return result;
    }
}

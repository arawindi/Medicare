package com.medichannel.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medichannel.entity.Appointment;
import com.medichannel.entity.AppointmentStatus;
import com.medichannel.entity.Consultation;
import com.medichannel.exception.ConflictException;
import com.medichannel.exception.ResourceNotFoundException;
import com.medichannel.repository.AppointmentRepository;
import com.medichannel.repository.ConsultationRepository;
import com.medichannel.security.AesGcmConverter;
import com.medichannel.service.AppointmentService;
import com.medichannel.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class PatientSummaryController {
    private final AppointmentRepository appointments;
    private final ConsultationRepository consultations;
    private final AppointmentService appointmentService;
    private final AuditLogService audit;
    private final JdbcTemplate jdbc;
    private final AesGcmConverter aes;
    private final ObjectMapper json;

    public record FeedbackInput(@Min(1) @Max(5) int rating,@Size(max=500) String comment) {}

    @GetMapping("/{id}/summary")
    @Transactional
    public Map<String,Object> summary(Authentication auth,@PathVariable Long id,HttpServletRequest request) {
        Long userId=Long.parseLong(auth.getName());
        Appointment ap=owned(userId,id);
        if(ap.getStatus()!=AppointmentStatus.COMPLETED)
            throw new ResourceNotFoundException("Completed consultation summary not found");
        Consultation consultation=consultations.findByAppointment_Id(id)
            .orElseThrow(() -> new ResourceNotFoundException("Consultation summary not found"));
        audit.record(userId,"CONSULTATION_RECORD_OPENED","APPOINTMENT",id.toString(),request.getRemoteAddr());
        List<Map<String,Object>> match=appointmentService.getMyAppointments(userId);
        Map<String,Object> apDto=match.stream().filter(x->id.equals(x.get("id"))).findFirst()
            .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        List<Map<String,String>> prescription=List.of();
        if(consultation.getPrescription()!=null&&!consultation.getPrescription().isBlank()){
            try {prescription=json.readValue(consultation.getPrescription(),
                new TypeReference<List<Map<String,String>>>(){});}
            catch(Exception ignored){prescription=List.of();}
        }
        Map<String,Object> detail=new LinkedHashMap<>();
        detail.put("diagnosis",consultation.getDiagnosis());
        detail.put("advice",consultation.getAdvice());
        detail.put("prescription",prescription);
        Map<String,Object> response=new LinkedHashMap<>();
        response.put("appointment",apDto);
        response.put("consultation",detail);
        response.put("feedback",ownFeedback(id));
        return response;
    }

    @PostMapping("/{id}/feedback")
    @Transactional
    public ResponseEntity<Map<String,Object>> feedback(Authentication auth,@PathVariable Long id,
            @Valid @RequestBody FeedbackInput req){
        Appointment ap=owned(Long.parseLong(auth.getName()),id);
        if(ap.getStatus()!=AppointmentStatus.COMPLETED)
            throw new ConflictException("Feedback requires a completed appointment");
        if(consultations.findByAppointment_Id(id).isEmpty())
            throw new ConflictException("Consultation summary is not available");
        if(ownFeedback(id)!=null)throw new ConflictException("Feedback has already been submitted");
        String comment=req.comment()==null?null:req.comment().trim();
        byte[] encrypted=comment==null||comment.isBlank()?null:aes.convertToDatabaseColumn(comment);
        try{
            jdbc.update("insert into feedback(appointment_id,patient_id,doctor_id,rating,comment_enc,status) "+
                "values(?,?,?,?,?,cast('PENDING' as feedback_status))",id,ap.getPatient().getId(),
                ap.getSession().getDoctor().getId(),req.rating(),encrypted);
        }catch(DataIntegrityViolationException e){throw new ConflictException("Feedback already exists");}
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("rating",req.rating(),"comment",comment==null?"":comment));
    }

    private Appointment owned(Long userId,Long id){
        Appointment ap=appointments.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        if(!ap.getPatient().getId().equals(userId))
            throw new ResourceNotFoundException("Appointment not found");
        return ap;
    }

    private Map<String,Object> ownFeedback(Long appointmentId){
        return jdbc.query("select rating,comment_enc from feedback where appointment_id=?",
            rs->{
                if(!rs.next())return null;
                Map<String,Object> item=new LinkedHashMap<>();
                item.put("rating",rs.getInt("rating"));
                byte[] value=rs.getBytes("comment_enc");
                item.put("comment",value==null?null:aes.convertToEntityAttribute(value));
                return item;
            },appointmentId);
    }
}

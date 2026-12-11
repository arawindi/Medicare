package com.medichannel.service;

import com.medichannel.entity.Appointment;
import com.medichannel.repository.AppointmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.Principal;

@Service
@RequiredArgsConstructor
public class WebSocketSecurityService {
    private final AppointmentRepository appointmentRepository;

    @Transactional(readOnly = true)
    public boolean canAccessConsultation(Principal principal, Long appointmentId) {
        if (principal == null || principal.getName() == null) return false;
        final Long userId;
        try { userId = Long.parseLong(principal.getName()); }
        catch (NumberFormatException ex) { return false; }
        Appointment appointment = appointmentRepository.findById(appointmentId).orElse(null);
        if (appointment == null || appointment.getSession().getSessionType().name().equals("PHYSICAL")) return false;
        return appointment.getPatient().getId().equals(userId)
                || appointment.getSession().getDoctor().getUser().getId().equals(userId);
    }
}

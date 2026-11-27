package com.medichannel.service;

import com.medichannel.entity.Appointment;
import com.medichannel.entity.Doctor;
import com.medichannel.repository.AppointmentRepository;
import com.medichannel.repository.DoctorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.Principal;

@Service
@RequiredArgsConstructor
public class WebSocketSecurityService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;

    public boolean canAccessConsultation(Principal principal, Long appointmentId) {
        if (principal == null) return false;
        Long userId = Long.parseLong(principal.getName());

        Appointment appointment = appointmentRepository.findById(appointmentId).orElse(null);
        if (appointment == null) return false;

        Long patientUserId = appointment.getPatient().getUser().getId();
        if (patientUserId.equals(userId)) {
            return true;
        }

        Doctor doctor = doctorRepository.findById(appointment.getSession().getDoctorId()).orElse(null);
        return doctor != null && doctor.getUser().getId().equals(userId);
    }
}
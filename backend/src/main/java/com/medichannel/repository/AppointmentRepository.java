package com.medichannel.repository;

import com.medichannel.entity.Appointment;
import com.medichannel.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    boolean existsBySessionIdAndPatientIdAndStatusNot(
            Long sessionId, Long patientId, AppointmentStatus status);

    @Query("SELECT MAX(a.appointmentNumber) FROM Appointment a WHERE a.session.id = :sessionId")
    Optional<Integer> findMaxAppointmentNumberBySessionId(@Param("sessionId") Long sessionId);

    List<Appointment> findByPatientIdOrderByIdDesc(Long patientId);

    List<Appointment> findBySessionIdOrderByAppointmentNumberAsc(Long sessionId);

    Optional<Appointment> findBySessionIdAndAppointmentNumber(Long sessionId, int appointmentNumber);
}
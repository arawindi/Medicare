package com.medichannel.repository;

import com.medichannel.entity.Appointment;
import com.medichannel.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    @Query("select (count(a) > 0) from Appointment a where a.session.id = :sessionId and a.patient.id = :patientId and a.status in :statuses")
    boolean existsActiveForPatientSession(@Param("sessionId") Long sessionId,
                                          @Param("patientId") Long patientId,
                                          @Param("statuses") List<AppointmentStatus> statuses);

    List<Appointment> findByPatient_IdOrderByCreatedAtDesc(Long patientId);
    List<Appointment> findBySession_IdOrderByAppointmentNumberAsc(Long sessionId);
    Optional<Appointment> findBySession_IdAndAppointmentNumber(Long sessionId, short appointmentNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Appointment a where a.id = :id")
    Optional<Appointment> findByIdForUpdate(@Param("id") Long id);

    @Query("select count(a) from Appointment a where a.session.id = :sessionId")
    long countBySessionId(@Param("sessionId") Long sessionId);
}

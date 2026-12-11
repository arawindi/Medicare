package com.medichannel.repository;

import com.medichannel.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByUser_Id(Long userId);
    boolean existsBySlmcNumber(String slmcNumber);
    boolean existsBySlmcNumberAndIdNot(String slmcNumber, Long id);
    List<Doctor> findByPublicProfileTrue();
    List<Doctor> findBySpecialisationIdAndPublicProfileTrue(Long specialisationId);
}

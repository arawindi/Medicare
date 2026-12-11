package com.medichannel.repository;

import com.medichannel.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByUser_Id(Long userId);
    Optional<Patient> findByUser_NicHash(byte[] nicHash);

    @Query("select (count(p) > 0) from Patient p where p.user.nicHash = :hash")
    boolean existsByNicHash(@Param("hash") byte[] hash);
}

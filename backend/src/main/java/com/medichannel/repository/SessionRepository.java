package com.medichannel.repository;

import com.medichannel.entity.Session;
import com.medichannel.entity.SessionStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface SessionRepository extends JpaRepository<Session, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Session s where s.id = :id")
    Optional<Session> findByIdForUpdate(@Param("id") Long id);

    List<Session> findByDoctor_User_IdOrderByStartsAtAsc(Long userId);
    List<Session> findByDoctor_IdOrderByStartsAtAsc(Long doctorId);
    List<Session> findByStatusInAndStartsAtAfterOrderByStartsAtAsc(List<SessionStatus> statuses, Instant after);
}

package com.medichannel.repository;

import com.medichannel.entity.Role;
import com.medichannel.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByRole(Role role);
    boolean existsByEmailHash(String emailHash);
    Optional<User> findByEmailHash(String emailHash);
}
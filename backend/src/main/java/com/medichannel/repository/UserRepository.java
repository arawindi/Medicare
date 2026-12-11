package com.medichannel.repository;

import com.medichannel.entity.Role;
import com.medichannel.entity.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByRole(Role role);

    @Query("select u from User u where u.role = :role and u.active = true and not exists (select d.id from Doctor d where d.user = u) order by u.createdAt")
    List<User> findUnlinkedAccountsByRole(@Param("role") Role role);

    @Query("select (count(u) > 0) from User u where u.emailHash = :hash")
    boolean existsByEmailHash(@Param("hash") byte[] hash);

    @Query("select u from User u where u.emailHash = :hash")
    Optional<User> findByEmailHash(@Param("hash") byte[] hash);

    @Query("select (count(u) > 0) from User u where u.nicHash = :hash")
    boolean existsByNicHash(@Param("hash") byte[] hash);
}

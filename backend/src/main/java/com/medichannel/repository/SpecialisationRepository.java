package com.medichannel.repository;
import com.medichannel.entity.Specialisation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface SpecialisationRepository extends JpaRepository<Specialisation, Long> {
    List<Specialisation> findByActiveTrueOrderByNameAsc();
}

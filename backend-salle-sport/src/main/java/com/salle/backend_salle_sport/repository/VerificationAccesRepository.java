package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.VerificationAcces;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VerificationAccesRepository extends JpaRepository<VerificationAcces, Long> {
    List<VerificationAcces> findTop100ByOrderByDateControleDesc();
}

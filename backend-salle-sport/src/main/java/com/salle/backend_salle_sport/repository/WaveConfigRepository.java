package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.WaveConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WaveConfigRepository extends JpaRepository<WaveConfig, Long> {
    Optional<WaveConfig> findTopByOrderByIdAsc();
}

package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.QrCodeWave;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QrCodeWaveRepository extends JpaRepository<QrCodeWave, Long> {
    List<QrCodeWave> findAllByOrderByMontantAsc();
    Optional<QrCodeWave> findFirstByMontant(Double montant);
}

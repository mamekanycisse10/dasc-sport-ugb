package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Membre;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MembreRepository extends JpaRepository<Membre, Long> {
    Optional<Membre> findByEmail(String email);
    Long countByStatut(String statut);
    Optional<Membre> findByQrCodeToken(String qrCodeToken);
}

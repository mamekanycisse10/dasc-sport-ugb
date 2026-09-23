package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findByEtudiantId(Long etudiantId);
    List<Reservation> findByActiviteId(Long activiteId);
    List<Reservation> findByStatut(String statut);
    long countByStatut(String statut);
    boolean existsByEtudiantIdAndActiviteId(Long etudiantId, Long activiteId);
}

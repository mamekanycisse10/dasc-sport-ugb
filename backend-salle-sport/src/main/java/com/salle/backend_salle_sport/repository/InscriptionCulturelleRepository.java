package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.InscriptionCulturelle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InscriptionCulturelleRepository extends JpaRepository<InscriptionCulturelle, Long> {
    List<InscriptionCulturelle> findByEtudiantId(Long etudiantId);
    List<InscriptionCulturelle> findByEvenementId(Long evenementId);
    boolean existsByEtudiantIdAndEvenementId(Long etudiantId, Long evenementId);
    Optional<InscriptionCulturelle> findByEtudiantIdAndEvenementId(Long etudiantId, Long evenementId);

    @Query("SELECT SUM(i.nbPlaces) FROM InscriptionCulturelle i WHERE i.evenement.id = :evenementId AND i.statut != 'ANNULEE'")
    Long countPlacesReservees(Long evenementId);
}

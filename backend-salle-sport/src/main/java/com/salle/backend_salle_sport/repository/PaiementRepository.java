package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaiementRepository extends JpaRepository<Paiement, Long> {
    List<Paiement> findByReservationId(Long reservationId);
    List<Paiement> findByEtudiantIdOrderByCreatedAtDesc(Long etudiantId);
    boolean existsByEtudiantIdAndTypePaiement(Long etudiantId, String typePaiement);

    // ── Mensualités ──────────────────────────────────────────────────────────
    boolean existsByEtudiantIdAndTypePaiementAndMoisConcerne(Long etudiantId, String typePaiement, String moisConcerne);

    Optional<Paiement> findByEtudiantIdAndTypePaiementAndMoisConcerne(Long etudiantId, String typePaiement, String moisConcerne);

    List<Paiement> findByEtudiantIdAndTypePaiementOrderByMoisConcerneDesc(Long etudiantId, String typePaiement);

    /** Toutes les mensualités d'une année donnée (filtre sur le préfixe "YYYY-") */
    @Query("SELECT p FROM Paiement p WHERE p.typePaiement = :type AND p.moisConcerne LIKE :prefixe")
    List<Paiement> findByTypePaiementAndAnnee(@Param("type") String type, @Param("prefixe") String prefixe);

    @Query("SELECT COUNT(p) FROM Paiement p WHERE p.typePaiement = 'MENSUALITE' AND p.moisConcerne = :mois AND p.statut = 'PAYE'")
    long countPayesByMois(@Param("mois") String mois);

    @Query("SELECT COUNT(p) FROM Paiement p WHERE p.typePaiement = 'MENSUALITE' AND p.moisConcerne = :mois AND p.statut <> 'PAYE'")
    long countImpayesByMois(@Param("mois") String mois);

    @Query("SELECT COALESCE(SUM(p.montant), 0) FROM Paiement p WHERE p.typePaiement = 'MENSUALITE' AND p.moisConcerne = :mois AND p.statut = 'PAYE'")
    Double sumMontantPayesByMois(@Param("mois") String mois);

    @Query("SELECT COALESCE(SUM(p.montant), 0) FROM Paiement p WHERE p.typePaiement = 'MENSUALITE' AND p.moisConcerne = :mois AND p.statut <> 'PAYE'")
    Double sumMontantImpayesByMois(@Param("mois") String mois);

    @Query("SELECT SUM(p.montant) FROM Paiement p WHERE p.statut = :statut")
    Double sumMontantByStatut(@Param("statut") String statut);
}

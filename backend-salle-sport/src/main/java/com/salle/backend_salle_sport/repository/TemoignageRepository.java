package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Temoignage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TemoignageRepository extends JpaRepository<Temoignage, Long> {
    List<Temoignage> findByStatutOrderByDateCreationDesc(String statut);
    List<Temoignage> findAllByOrderByDateCreationDesc();
    boolean existsByUtilisateurIdAndStatut(Long utilisateurId, String statut);
}

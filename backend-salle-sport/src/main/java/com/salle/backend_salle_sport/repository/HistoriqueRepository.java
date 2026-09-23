package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Historique;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HistoriqueRepository extends JpaRepository<Historique, Long> {
    List<Historique> findByUtilisateurEmailOrderByDateActionDesc(String email);
    List<Historique> findByEntite(String entite);
    List<Historique> findByLuFalse();
    long countByLuFalse();
}

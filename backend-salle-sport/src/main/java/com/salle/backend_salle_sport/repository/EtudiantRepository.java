package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Etudiant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EtudiantRepository extends JpaRepository<Etudiant, Long> {
    Optional<Etudiant> findByEmail(String email);
    Optional<Etudiant> findByUtilisateurEmail(String email);
    Optional<Etudiant> findByUtilisateurId(Long utilisateurId);

    @Query("SELECT e FROM Etudiant e WHERE e.utilisateur.id = :uid")
    Optional<Etudiant> findByUtilisateurIdJpql(@Param("uid") Long uid);

    @Query("SELECT e FROM Etudiant e WHERE e.utilisateur.email = :email")
    Optional<Etudiant> findByUtilisateurEmailJpql(@Param("email") String email);

    boolean existsByEmail(String email);
    boolean existsByMatricule(String matricule);
    List<Etudiant> findByStatut(String statut);
    long countByStatut(String statut);
    Optional<Etudiant> findByQrCodeToken(String qrCodeToken);
}

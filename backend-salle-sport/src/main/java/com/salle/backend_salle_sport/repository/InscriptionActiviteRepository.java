package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.InscriptionActivite;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InscriptionActiviteRepository extends JpaRepository<InscriptionActivite, Long> {
    List<InscriptionActivite> findByEtudiantId(Long etudiantId);
    List<InscriptionActivite> findByActiviteId(Long activiteId);
    boolean existsByEtudiantIdAndActiviteId(Long etudiantId, Long activiteId);
    int countByActiviteIdAndStatutNot(Long activiteId, String statut);
}

package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Activite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ActiviteRepository extends JpaRepository<Activite, Long> {
    List<Activite> findByStatut(String statut);
    List<Activite> findByCoachId(Long coachId);
    List<Activite> findByPublieTrue();
    List<Activite> findByStatutAndPublieTrue(String statut);

    @Modifying
    @Query(value = "UPDATE activites SET publie = :publie WHERE id = :id", nativeQuery = true)
    int updatePublie(@Param("id") Long id, @Param("publie") boolean publie);
}

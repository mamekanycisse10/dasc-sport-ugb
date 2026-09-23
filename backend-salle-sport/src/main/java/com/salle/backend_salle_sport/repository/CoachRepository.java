package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Coach;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CoachRepository extends JpaRepository<Coach, Long> {
    List<Coach> findByStatut(String statut);
    List<Coach> findByPublieTrue();

    @Modifying
    @Query(value = "UPDATE coachs SET publie = :publie WHERE id = :id", nativeQuery = true)
    int updatePublie(@Param("id") Long id, @Param("publie") boolean publie);
}

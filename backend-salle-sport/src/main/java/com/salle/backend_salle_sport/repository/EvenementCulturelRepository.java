package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.EvenementCulturel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EvenementCulturelRepository extends JpaRepository<EvenementCulturel, Long> {
    List<EvenementCulturel> findByPublieTrueOrderByDateAsc();
    List<EvenementCulturel> findAllByOrderByDateAsc();
    List<EvenementCulturel> findByPublieTrueAndCreatedAtAfterOrderByCreatedAtDesc(LocalDateTime depuis);
}

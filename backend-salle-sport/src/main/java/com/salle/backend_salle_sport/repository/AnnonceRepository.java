package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Annonce;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnonceRepository extends JpaRepository<Annonce, Long> {
    List<Annonce> findByActif(Boolean actif);
    List<Annonce> findByActifOrderByDatePublicationDesc(Boolean actif);
}

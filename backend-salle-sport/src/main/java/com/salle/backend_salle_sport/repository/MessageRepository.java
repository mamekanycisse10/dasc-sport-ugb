package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByLu(Boolean lu);
    long countByLu(Boolean lu);
    List<Message> findAllByOrderByDateEnvoiDesc();
    List<Message> findByEtudiantIdOrderByDateEnvoiDesc(Long etudiantId);
    List<Message> findByEmailExpediteurOrderByDateEnvoiDesc(String emailExpediteur);
}

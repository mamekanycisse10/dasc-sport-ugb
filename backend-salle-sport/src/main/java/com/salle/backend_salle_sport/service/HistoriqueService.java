package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.HistoriqueDTO;
import com.salle.backend_salle_sport.entity.Historique;
import com.salle.backend_salle_sport.repository.HistoriqueRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class HistoriqueService {

    @Autowired
    private HistoriqueRepository historiqueRepository;

    public List<HistoriqueDTO> findAll() {
        return historiqueRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public List<HistoriqueDTO> findByEmail(String email) {
        return historiqueRepository.findByUtilisateurEmailOrderByDateActionDesc(email).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public void enregistrer(String email, String action, String entite, Long entiteId, String details) {
        Historique historique = Historique.builder()
                .utilisateurEmail(email)
                .action(action)
                .entite(entite)
                .entiteId(entiteId)
                .details(details)
                .dateAction(LocalDateTime.now())
                .build();
        historiqueRepository.save(historique);
    }

    @Transactional
    public void delete(Long id) {
        if (!historiqueRepository.existsById(id)) {
            throw new RuntimeException("Historique non trouvé avec l'id: " + id);
        }
        historiqueRepository.deleteById(id);
    }

    private HistoriqueDTO toDTO(Historique h) {
        HistoriqueDTO dto = new HistoriqueDTO();
        dto.setId(h.getId());
        dto.setUtilisateurEmail(h.getUtilisateurEmail());
        dto.setAction(h.getAction());
        dto.setEntite(h.getEntite());
        dto.setEntiteId(h.getEntiteId());
        dto.setDetails(h.getDetails());
        dto.setDateAction(h.getDateAction());
        return dto;
    }
}

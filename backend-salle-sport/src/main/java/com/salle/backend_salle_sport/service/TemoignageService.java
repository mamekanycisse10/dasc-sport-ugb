package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.TemoignageDTO;
import com.salle.backend_salle_sport.entity.Temoignage;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.repository.TemoignageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class TemoignageService {

    @Autowired
    private TemoignageRepository temoignageRepository;

    public List<TemoignageDTO> findPublies() {
        return temoignageRepository.findByStatutOrderByDateCreationDesc("PUBLIE")
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<TemoignageDTO> findAll() {
        return temoignageRepository.findAllByOrderByDateCreationDesc()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public TemoignageDTO create(TemoignageDTO dto) {
        Utilisateur user = getCurrentUser();
        Temoignage t = new Temoignage();
        t.setUtilisateurId(user.getId());
        t.setNom(dto.getNom() != null ? dto.getNom() : "");
        t.setPrenom(dto.getPrenom() != null ? dto.getPrenom() : "");
        t.setActivite(dto.getActivite());
        t.setNote(dto.getNote());
        t.setCommentaire(dto.getCommentaire());
        t.setStatut("EN_ATTENTE");
        return toDTO(temoignageRepository.save(t));
    }

    @Transactional
    public TemoignageDTO publier(Long id) {
        Temoignage t = temoignageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Témoignage non trouvé"));
        t.setStatut("PUBLIE");
        return toDTO(temoignageRepository.save(t));
    }

    @Transactional
    public TemoignageDTO refuser(Long id) {
        Temoignage t = temoignageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Témoignage non trouvé"));
        t.setStatut("REFUSE");
        return toDTO(temoignageRepository.save(t));
    }

    @Transactional
    public void delete(Long id) {
        if (!temoignageRepository.existsById(id)) {
            throw new RuntimeException("Témoignage non trouvé");
        }
        temoignageRepository.deleteById(id);
    }

    private Utilisateur getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof Utilisateur) return (Utilisateur) principal;
        throw new RuntimeException("Utilisateur non authentifié");
    }

    private TemoignageDTO toDTO(Temoignage t) {
        TemoignageDTO dto = new TemoignageDTO();
        dto.setId(t.getId());
        dto.setUtilisateurId(t.getUtilisateurId());
        dto.setNom(t.getNom());
        dto.setPrenom(t.getPrenom());
        dto.setActivite(t.getActivite());
        dto.setNote(t.getNote());
        dto.setCommentaire(t.getCommentaire());
        dto.setStatut(t.getStatut());
        dto.setDateCreation(t.getDateCreation());
        return dto;
    }
}

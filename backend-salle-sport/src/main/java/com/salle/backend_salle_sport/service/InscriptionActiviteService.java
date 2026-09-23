package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.InscriptionActiviteDTO;
import com.salle.backend_salle_sport.entity.*;
import com.salle.backend_salle_sport.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class InscriptionActiviteService {

    @Autowired private InscriptionActiviteRepository inscriptionRepo;
    @Autowired private EtudiantRepository etudiantRepo;
    @Autowired private ActiviteRepository activiteRepo;

    public InscriptionActiviteDTO inscrire(Long etudiantId, Long activiteId) {
        if (inscriptionRepo.existsByEtudiantIdAndActiviteId(etudiantId, activiteId)) {
            throw new RuntimeException("Déjà inscrit à cette activité");
        }
        Etudiant etudiant = etudiantRepo.findById(etudiantId)
            .orElseThrow(() -> new RuntimeException("Étudiant non trouvé"));
        Activite activite = activiteRepo.findById(activiteId)
            .orElseThrow(() -> new RuntimeException("Activité non trouvée"));

        InscriptionActivite inscription = InscriptionActivite.builder()
            .etudiant(etudiant)
            .activite(activite)
            .statut("EN_ATTENTE")
            .build();
        return toDTO(inscriptionRepo.save(inscription));
    }

    public List<InscriptionActiviteDTO> findByEtudiant(Long etudiantId) {
        return inscriptionRepo.findByEtudiantId(etudiantId).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<InscriptionActiviteDTO> findAll() {
        return inscriptionRepo.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    public InscriptionActiviteDTO updateStatut(Long id, String statut) {
        InscriptionActivite i = inscriptionRepo.findById(id)
            .orElseThrow(() -> new RuntimeException("Inscription non trouvée"));
        i.setStatut(statut);
        return toDTO(inscriptionRepo.save(i));
    }

    public void annuler(Long id) {
        InscriptionActivite i = inscriptionRepo.findById(id)
            .orElseThrow(() -> new RuntimeException("Inscription non trouvée"));
        inscriptionRepo.delete(i);
    }

    private InscriptionActiviteDTO toDTO(InscriptionActivite i) {
        InscriptionActiviteDTO dto = new InscriptionActiviteDTO();
        dto.setId(i.getId());
        dto.setStatut(i.getStatut());
        dto.setCreatedAt(i.getCreatedAt());
        if (i.getEtudiant() != null) {
            dto.setEtudiantId(i.getEtudiant().getId());
            dto.setEtudiantNom(i.getEtudiant().getNom());
            dto.setEtudiantPrenom(i.getEtudiant().getPrenom());
            dto.setEtudiantEmail(i.getEtudiant().getEmail());
            dto.setEtudiantPhoto(i.getEtudiant().getPhoto());
            dto.setEtudiantFaculte(i.getEtudiant().getFaculte());
            dto.setEtudiantMatricule(i.getEtudiant().getMatricule());
            if (i.getEtudiant().getUtilisateur() != null) {
                dto.setEtudiantTypePratiquant(i.getEtudiant().getUtilisateur().getTypePratiquant());
            }
        }
        if (i.getActivite() != null) {
            dto.setActiviteId(i.getActivite().getId());
            dto.setActiviteNom(i.getActivite().getNom());
            dto.setActivitePrix(i.getActivite().getPrix());
        }
        return dto;
    }
}

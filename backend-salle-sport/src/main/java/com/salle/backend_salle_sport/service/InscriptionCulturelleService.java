package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.InscriptionCulturelleDTO;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.EvenementCulturel;
import com.salle.backend_salle_sport.entity.InscriptionCulturelle;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.EvenementCulturelRepository;
import com.salle.backend_salle_sport.repository.InscriptionCulturelleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class InscriptionCulturelleService {

    @Autowired private InscriptionCulturelleRepository repository;
    @Autowired private EtudiantRepository etudiantRepository;
    @Autowired private EvenementCulturelRepository evenementRepository;

    public List<InscriptionCulturelleDTO> findAll() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<InscriptionCulturelleDTO> findByEtudiant(Long etudiantId) {
        return repository.findByEtudiantId(etudiantId).stream().map(this::toDTO).collect(Collectors.toList());
    }

    public List<InscriptionCulturelleDTO> findByEvenement(Long evenementId) {
        return repository.findByEvenementId(evenementId).stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public InscriptionCulturelleDTO inscrire(Long etudiantId, Long evenementId, Integer nbPlaces) {
        if (repository.existsByEtudiantIdAndEvenementId(etudiantId, evenementId)) {
            throw new RuntimeException("Déjà inscrit à cet événement.");
        }
        Etudiant etudiant = etudiantRepository.findById(etudiantId)
                .orElseThrow(() -> new RuntimeException("Étudiant introuvable"));
        EvenementCulturel evenement = evenementRepository.findById(evenementId)
                .orElseThrow(() -> new RuntimeException("Événement introuvable"));

        if (evenement.getMaxPlaces() != null) {
            Long reserveesL = repository.countPlacesReservees(evenementId);
            int reservees = (reserveesL != null) ? reserveesL.intValue() : 0;
            if (reservees + (nbPlaces == null ? 1 : nbPlaces) > evenement.getMaxPlaces()) {
                throw new RuntimeException("Plus de places disponibles.");
            }
        }

        InscriptionCulturelle inscription = InscriptionCulturelle.builder()
                .etudiant(etudiant)
                .evenement(evenement)
                .nbPlaces(nbPlaces == null ? 1 : nbPlaces)
                .statut("EN_ATTENTE")
                .build();
        return toDTO(repository.save(inscription));
    }

    @Transactional
    public InscriptionCulturelleDTO updateStatut(Long id, String statut) {
        InscriptionCulturelle i = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inscription introuvable"));
        i.setStatut(statut);
        return toDTO(repository.save(i));
    }

    @Transactional
    public void annuler(Long id) {
        if (!repository.existsById(id)) throw new RuntimeException("Inscription introuvable");
        repository.deleteById(id);
    }

    private InscriptionCulturelleDTO toDTO(InscriptionCulturelle i) {
        InscriptionCulturelleDTO dto = new InscriptionCulturelleDTO();
        dto.setId(i.getId());
        dto.setNbPlaces(i.getNbPlaces());
        dto.setStatut(i.getStatut());
        dto.setCreatedAt(i.getCreatedAt());
        if (i.getEtudiant() != null) {
            dto.setEtudiantId(i.getEtudiant().getId());
            dto.setEtudiantNom(i.getEtudiant().getNom());
            dto.setEtudiantPrenom(i.getEtudiant().getPrenom());
            dto.setEtudiantEmail(i.getEtudiant().getEmail());
            dto.setEtudiantPhoto(i.getEtudiant().getPhoto());
        }
        if (i.getEvenement() != null) {
            dto.setEvenementId(i.getEvenement().getId());
            dto.setEvenementTitre(i.getEvenement().getTitre());
            dto.setEvenementCategorie(i.getEvenement().getCategorie());
            dto.setEvenementDate(i.getEvenement().getDate() != null ? i.getEvenement().getDate().toString() : null);
        }
        return dto;
    }
}

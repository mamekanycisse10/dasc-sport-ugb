package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.MembreDTO;
import com.salle.backend_salle_sport.entity.Membre;
import com.salle.backend_salle_sport.exception.ResourceNotFoundException;
import com.salle.backend_salle_sport.repository.MembreRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class MembreService {

    @Autowired
    private MembreRepository membreRepository;

    /**
     * Récupère tous les membres
     */
    public List<MembreDTO> getAllMembres() {
        return membreRepository.findAll()
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Récupère un membre par ID
     */
    public MembreDTO getMembreById(Long id) {
        Membre membre = membreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Membre introuvable avec l'ID: " + id));
        return convertToDTO(membre);
    }

    /**
     * Crée un nouveau membre
     */
    public MembreDTO createMembre(MembreDTO membreDTO) {
        // Vérifier que l'email n'existe pas déjà
        membreRepository.findByEmail(membreDTO.getEmail())
                .ifPresent(m -> {
                    throw new RuntimeException("Un membre avec cet email existe déjà");
                });

        Membre membre = new Membre();
        membre.setNom(membreDTO.getNom());
        membre.setPrenom(membreDTO.getPrenom());
        membre.setTelephone(membreDTO.getTelephone());
        membre.setEmail(membreDTO.getEmail());
        membre.setStatut(membreDTO.getStatut() != null ? membreDTO.getStatut() : "ACTIF");
        membre.setCreatedAt(LocalDateTime.now());

        Membre savedMembre = membreRepository.save(membre);
        return convertToDTO(savedMembre);
    }

    /**
     * Met à jour un membre existant
     */
    public MembreDTO updateMembre(Long id, MembreDTO membreDTO) {
        Membre membre = membreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Membre introuvable avec l'ID: " + id));

        // Vérifier l'email si il a changé
        if (!membre.getEmail().equals(membreDTO.getEmail())) {
            membreRepository.findByEmail(membreDTO.getEmail())
                    .ifPresent(m -> {
                        throw new RuntimeException("Un membre avec cet email existe déjà");
                    });
        }

        membre.setNom(membreDTO.getNom());
        membre.setPrenom(membreDTO.getPrenom());
        membre.setTelephone(membreDTO.getTelephone());
        membre.setEmail(membreDTO.getEmail());
        membre.setStatut(membreDTO.getStatut());

        Membre updatedMembre = membreRepository.save(membre);
        return convertToDTO(updatedMembre);
    }

    /**
     * Supprime un membre
     */
    public void deleteMembre(Long id) {
        Membre membre = membreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Membre introuvable avec l'ID: " + id));
        membreRepository.delete(membre);
    }

    /**
     * Compte les membres actifs
     */
    public Long countMembresActifs() {
        return membreRepository.countByStatut("ACTIF");
    }

    /**
     * Convertit une entité Membre en DTO
     */
    private MembreDTO convertToDTO(Membre membre) {
        return new MembreDTO(
                membre.getId(),
                membre.getNom(),
                membre.getPrenom(),
                membre.getTelephone(),
                membre.getEmail(),
                membre.getStatut()
        );
    }
}

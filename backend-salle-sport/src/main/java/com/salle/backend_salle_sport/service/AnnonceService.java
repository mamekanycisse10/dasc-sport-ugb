package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.AnnonceDTO;
import com.salle.backend_salle_sport.entity.Annonce;
import com.salle.backend_salle_sport.repository.AnnonceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AnnonceService {

    @Autowired
    private AnnonceRepository annonceRepository;

    public List<AnnonceDTO> findAll() {
        return annonceRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public List<AnnonceDTO> findActives() {
        return annonceRepository.findByActifOrderByDatePublicationDesc(true).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public AnnonceDTO findById(Long id) {
        Annonce a = annonceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Annonce non trouvée avec l'id: " + id));
        return toDTO(a);
    }

    @Transactional
    public AnnonceDTO create(AnnonceDTO dto) {
        Annonce annonce = toEntity(dto);
        Annonce saved = annonceRepository.save(annonce);
        return toDTO(saved);
    }

    @Transactional
    public AnnonceDTO update(Long id, AnnonceDTO dto) {
        Annonce existing = annonceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Annonce non trouvée avec l'id: " + id));

        if (dto.getTitre() != null) existing.setTitre(dto.getTitre());
        if (dto.getContenu() != null) existing.setContenu(dto.getContenu());
        if (dto.getType() != null) existing.setType(dto.getType());
        if (dto.getActif() != null) existing.setActif(dto.getActif());
        if (dto.getDateExpiration() != null) existing.setDateExpiration(dto.getDateExpiration());
        if (dto.getDateProgrammee() != null) existing.setDateProgrammee(dto.getDateProgrammee());

        Annonce saved = annonceRepository.save(existing);
        return toDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!annonceRepository.existsById(id)) {
            throw new RuntimeException("Annonce non trouvée avec l'id: " + id);
        }
        annonceRepository.deleteById(id);
    }

    @Transactional
    public AnnonceDTO toggleActif(Long id) {
        Annonce annonce = annonceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Annonce non trouvée avec l'id: " + id));
        annonce.setActif(!annonce.getActif());
        Annonce saved = annonceRepository.save(annonce);
        return toDTO(saved);
    }

    private AnnonceDTO toDTO(Annonce a) {
        AnnonceDTO dto = new AnnonceDTO();
        dto.setId(a.getId());
        dto.setTitre(a.getTitre());
        dto.setContenu(a.getContenu());
        dto.setType(a.getType());
        dto.setActif(a.getActif());
        dto.setDatePublication(a.getDatePublication());
        dto.setDateExpiration(a.getDateExpiration());
        dto.setDateProgrammee(a.getDateProgrammee());
        return dto;
    }

    private Annonce toEntity(AnnonceDTO dto) {
        Annonce a = new Annonce();
        a.setTitre(dto.getTitre());
        a.setContenu(dto.getContenu());
        a.setType(dto.getType());
        a.setActif(dto.getActif() != null ? dto.getActif() : true);
        a.setDateExpiration(dto.getDateExpiration());
        a.setDateProgrammee(dto.getDateProgrammee());
        return a;
    }
}

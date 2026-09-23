package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.EvenementCulturelDTO;
import com.salle.backend_salle_sport.entity.EvenementCulturel;
import com.salle.backend_salle_sport.repository.EvenementCulturelRepository;
import com.salle.backend_salle_sport.repository.InscriptionCulturelleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class EvenementCulturelService {

    @Autowired
    private EvenementCulturelRepository repository;

    @Autowired
    private InscriptionCulturelleRepository inscriptionRepository;

    public List<EvenementCulturelDTO> findAll() {
        return repository.findAllByOrderByDateAsc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public List<EvenementCulturelDTO> findPublies() {
        return repository.findByPublieTrueOrderByDateAsc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public EvenementCulturelDTO findById(Long id) {
        EvenementCulturel e = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Événement culturel introuvable : " + id));
        return toDTO(e);
    }

    @Transactional
    public EvenementCulturelDTO create(EvenementCulturelDTO dto) {
        EvenementCulturel e = toEntity(dto);
        return toDTO(repository.save(e));
    }

    @Transactional
    public EvenementCulturelDTO update(Long id, EvenementCulturelDTO dto) {
        EvenementCulturel e = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Événement culturel introuvable : " + id));
        if (dto.getTitre() != null) e.setTitre(dto.getTitre());
        if (dto.getDescription() != null) e.setDescription(dto.getDescription());
        if (dto.getCategorie() != null) e.setCategorie(dto.getCategorie());
        if (dto.getImageUrl() != null) e.setImageUrl(dto.getImageUrl());
        if (dto.getDate() != null && !dto.getDate().isBlank()) e.setDate(LocalDate.parse(dto.getDate()));
        else if (dto.getDate() != null) e.setDate(null);
        if (dto.getHeureDebut() != null) e.setHeureDebut(dto.getHeureDebut());
        if (dto.getHeureFin() != null) e.setHeureFin(dto.getHeureFin());
        if (dto.getLieu() != null) e.setLieu(dto.getLieu());
        if (dto.getOrganisateur() != null) e.setOrganisateur(dto.getOrganisateur());
        e.setPrix(dto.getPrix());
        e.setMaxPlaces(dto.getMaxPlaces());
        if (dto.getInscriptionRequise() != null) e.setInscriptionRequise(dto.getInscriptionRequise());
        if (dto.getPublie() != null) e.setPublie(dto.getPublie());
        return toDTO(repository.save(e));
    }

    @Transactional
    public EvenementCulturelDTO togglePublication(Long id) {
        EvenementCulturel e = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Événement culturel introuvable : " + id));
        e.setPublie(!Boolean.TRUE.equals(e.getPublie()));
        return toDTO(repository.save(e));
    }

    public List<EvenementCulturelDTO> nouveauxDepuis(LocalDateTime depuis) {
        return repository.findByPublieTrueAndCreatedAtAfterOrderByCreatedAtDesc(depuis)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) throw new RuntimeException("Événement culturel introuvable : " + id);
        repository.deleteById(id);
    }

    private EvenementCulturelDTO toDTO(EvenementCulturel e) {
        EvenementCulturelDTO dto = new EvenementCulturelDTO();
        dto.setId(e.getId());
        dto.setTitre(e.getTitre());
        dto.setDescription(e.getDescription());
        dto.setCategorie(e.getCategorie());
        dto.setImageUrl(e.getImageUrl());
        dto.setDate(e.getDate() != null ? e.getDate().toString() : null);
        dto.setHeureDebut(e.getHeureDebut());
        dto.setHeureFin(e.getHeureFin());
        dto.setLieu(e.getLieu());
        dto.setOrganisateur(e.getOrganisateur());
        dto.setPrix(e.getPrix());
        dto.setMaxPlaces(e.getMaxPlaces());
        dto.setInscriptionRequise(Boolean.TRUE.equals(e.getInscriptionRequise()));
        dto.setPublie(Boolean.TRUE.equals(e.getPublie()));
        dto.setCreatedAt(e.getCreatedAt());
        if (e.getMaxPlaces() != null) {
            Long reservees = inscriptionRepository.countPlacesReservees(e.getId());
            int r = (reservees != null) ? reservees.intValue() : 0;
            dto.setPlacesDisponibles(Math.max(0, e.getMaxPlaces() - r));
        }
        return dto;
    }

    private EvenementCulturel toEntity(EvenementCulturelDTO dto) {
        EvenementCulturel e = new EvenementCulturel();
        e.setTitre(dto.getTitre());
        e.setDescription(dto.getDescription());
        e.setCategorie(dto.getCategorie());
        e.setImageUrl(dto.getImageUrl());
        e.setDate(dto.getDate() != null && !dto.getDate().isBlank() ? LocalDate.parse(dto.getDate()) : null);
        e.setHeureDebut(dto.getHeureDebut());
        e.setHeureFin(dto.getHeureFin());
        e.setLieu(dto.getLieu());
        e.setOrganisateur(dto.getOrganisateur());
        e.setPrix(dto.getPrix());
        e.setMaxPlaces(dto.getMaxPlaces());
        e.setInscriptionRequise(dto.getInscriptionRequise() != null ? dto.getInscriptionRequise() : false);
        e.setPublie(dto.getPublie() != null ? dto.getPublie() : true);
        return e;
    }
}

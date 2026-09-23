package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.CoachDTO;
import com.salle.backend_salle_sport.entity.Activite;
import com.salle.backend_salle_sport.entity.Coach;
import com.salle.backend_salle_sport.repository.ActiviteRepository;
import com.salle.backend_salle_sport.repository.CoachRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CoachService {

    @Autowired
    private CoachRepository coachRepository;

    @Autowired
    private ActiviteRepository activiteRepository;

    @Value("${file.upload-dir}")
    private String uploadDir;

    private Path uploadsPath;

    @PostConstruct
    public void init() throws IOException {
        uploadsPath = Paths.get(new File(uploadDir).getAbsolutePath());
        Files.createDirectories(uploadsPath);
    }

    public List<CoachDTO> findAll() {
        return coachRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public CoachDTO findById(Long id) {
        Coach coach = coachRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coach non trouvé avec l'id: " + id));
        return toDTO(coach);
    }

    @Transactional
    public CoachDTO create(CoachDTO dto) {
        Coach coach = toEntity(dto);
        Coach saved = coachRepository.save(coach);
        return toDTO(saved);
    }

    @Transactional
    public CoachDTO update(Long id, CoachDTO dto) {
        Coach existing = coachRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coach non trouvé avec l'id: " + id));

        if (dto.getNom() != null) existing.setNom(dto.getNom());
        if (dto.getPrenom() != null) existing.setPrenom(dto.getPrenom());
        if (dto.getSpecialite() != null) existing.setSpecialite(dto.getSpecialite());
        if (dto.getExperience() != null) existing.setExperience(dto.getExperience());
        if (dto.getEmail() != null) existing.setEmail(dto.getEmail());
        if (dto.getTelephone() != null) existing.setTelephone(dto.getTelephone());
        if (dto.getPhoto() != null) existing.setPhoto(dto.getPhoto());
        if (dto.getStatut() != null) existing.setStatut(dto.getStatut());
        if (dto.getPublie() != null) existing.setPublie(dto.getPublie());

        Coach saved = coachRepository.save(existing);
        return toDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!coachRepository.existsById(id)) {
            throw new RuntimeException("Coach non trouvé avec l'id: " + id);
        }
        // Dissocier les activités liées avant suppression (évite la contrainte FK)
        List<Activite> activites = activiteRepository.findByCoachId(id);
        for (Activite a : activites) {
            a.setCoach(null);
            activiteRepository.save(a);
        }
        coachRepository.deleteById(id);
    }

    @Transactional
    public CoachDTO uploadPhoto(Long id, MultipartFile file) throws IOException {
        Coach coach = coachRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coach non trouvé avec l'id: " + id));
        if (coach.getPhoto() != null) {
            String oldFilename = coach.getPhoto()
                    .replace("/api/files/", "")
                    .replace("/uploads/", "");
            Files.deleteIfExists(uploadsPath.resolve(oldFilename));
        }
        String ext = "";
        String original = file.getOriginalFilename();
        if (original != null && original.contains(".")) {
            ext = original.substring(original.lastIndexOf('.'));
        }
        String filename = "coach_" + id + "_" + UUID.randomUUID() + ext;
        Files.write(uploadsPath.resolve(filename), file.getBytes());
        coach.setPhoto("/api/files/" + filename);
        return toDTO(coachRepository.save(coach));
    }

    @Transactional
    public CoachDTO deletePhoto(Long id) throws IOException {
        Coach coach = coachRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coach non trouvé avec l'id: " + id));
        if (coach.getPhoto() != null) {
            String filename = coach.getPhoto()
                    .replace("/api/files/", "")
                    .replace("/uploads/", "");
            Files.deleteIfExists(uploadsPath.resolve(filename));
            coach.setPhoto(null);
            coachRepository.save(coach);
        }
        return toDTO(coach);
    }

    public List<CoachDTO> findByStatut(String statut) {
        return coachRepository.findByStatut(statut).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public List<CoachDTO> findPublies() {
        return coachRepository.findAll().stream()
                .filter(c -> !Boolean.FALSE.equals(c.getPublie()))
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public CoachDTO togglePublication(Long id) {
        Coach coach = coachRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Coach introuvable avec l'id: " + id));
        boolean nouvelEtat = !Boolean.TRUE.equals(coach.getPublie());
        coachRepository.updatePublie(id, nouvelEtat);
        coach.setPublie(nouvelEtat);
        return toDTO(coach);
    }

    private CoachDTO toDTO(Coach c) {
        CoachDTO dto = new CoachDTO();
        dto.setId(c.getId());
        dto.setPhoto(c.getPhoto());
        dto.setNom(c.getNom());
        dto.setPrenom(c.getPrenom());
        dto.setSpecialite(c.getSpecialite());
        dto.setExperience(c.getExperience());
        dto.setEmail(c.getEmail());
        dto.setTelephone(c.getTelephone());
        dto.setStatut(c.getStatut());
        dto.setPublie(c.getPublie() == null ? true : c.getPublie());
        return dto;
    }

    private Coach toEntity(CoachDTO dto) {
        Coach c = new Coach();
        c.setPhoto(dto.getPhoto());
        c.setNom(dto.getNom());
        c.setPrenom(dto.getPrenom());
        c.setSpecialite(dto.getSpecialite());
        c.setExperience(dto.getExperience());
        c.setEmail(dto.getEmail());
        c.setTelephone(dto.getTelephone());
        c.setStatut(dto.getStatut() != null ? dto.getStatut() : "ACTIF");
        c.setPublie(dto.getPublie() == null ? true : dto.getPublie());
        return c;
    }
}

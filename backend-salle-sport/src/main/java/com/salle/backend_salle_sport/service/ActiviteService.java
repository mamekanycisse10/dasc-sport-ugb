package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.ActiviteDTO;
import com.salle.backend_salle_sport.entity.Activite;
import com.salle.backend_salle_sport.entity.Coach;
import com.salle.backend_salle_sport.exception.BadRequestException;
import com.salle.backend_salle_sport.exception.ResourceNotFoundException;
import com.salle.backend_salle_sport.repository.ActiviteRepository;
import com.salle.backend_salle_sport.repository.CoachRepository;
import com.salle.backend_salle_sport.repository.InscriptionActiviteRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ActiviteService {

    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp");
    private static final Set<String> ALLOWED_IMAGE_CONTENT_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    @Autowired
    private ActiviteRepository activiteRepository;

    @Autowired
    private CoachRepository coachRepository;

    @Autowired
    private InscriptionActiviteRepository inscriptionActiviteRepository;

    @Value("${file.upload-dir}")
    private String uploadDir;

    private Path uploadsPath;
    private Path activiteUploadsPath;

    @PostConstruct
    public void init() throws IOException {
        this.uploadsPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.activiteUploadsPath = this.uploadsPath.resolve("activites").normalize();
        Files.createDirectories(this.activiteUploadsPath);
    }

    public List<ActiviteDTO> findAll() {
        return activiteRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public ActiviteDTO findById(Long id) {
        Activite activite = activiteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activité non trouvée avec l'id: " + id));
        return toDTO(activite);
    }

    @Transactional
    public ActiviteDTO create(ActiviteDTO dto) {
        Activite activite = toEntity(dto);
        Activite saved = activiteRepository.save(activite);
        return toDTO(saved);
    }

    @Transactional
    public ActiviteDTO update(Long id, ActiviteDTO dto) {
        Activite existing = activiteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activité non trouvée avec l'id: " + id));

        if (dto.getNom() != null) existing.setNom(dto.getNom());
        if (dto.getDescription() != null) existing.setDescription(dto.getDescription());
        if (dto.getSalle() != null) existing.setSalle(dto.getSalle());
        if (dto.getHoraire() != null) existing.setHoraire(dto.getHoraire());
        existing.setDuree(dto.getDuree());   // null = effacer la durée
        if (dto.getMaxPersonnes() != null) existing.setMaxPersonnes(dto.getMaxPersonnes());
        existing.setPrix(dto.getPrix());     // null = effacer le tarif
        if (dto.getNiveau() != null) existing.setNiveau(dto.getNiveau());
        if (dto.getStatut() != null) existing.setStatut(dto.getStatut());
        if (dto.getPublie() != null) existing.setPublie(dto.getPublie());
        if (dto.getPhoto() != null) existing.setPhoto(dto.getPhoto());

        if (dto.getCoachId() != null) {
            Coach coach = coachRepository.findById(dto.getCoachId()).orElse(null);
            existing.setCoach(coach);
        } else if (dto.getCoachId() == null && dto.getCoachNom() == null) {
            // Don't change coach if not specified
        }

        Activite saved = activiteRepository.save(existing);
        return toDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!activiteRepository.existsById(id)) {
            throw new RuntimeException("Activité non trouvée avec l'id: " + id);
        }
        activiteRepository.deleteById(id);
    }

    @Transactional
    public ActiviteDTO uploadImage(Long id, MultipartFile file) throws IOException {
        Activite activite = activiteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Activité non trouvée avec l'id: " + id));

        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Aucun fichier image fourni.");
        }

        String original = file.getOriginalFilename();
        String ext = "";
        if (original != null && original.contains(".")) {
            ext = original.substring(original.lastIndexOf('.')).toLowerCase(Locale.ROOT);
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_IMAGE_EXTENSIONS.contains(ext) || !ALLOWED_IMAGE_CONTENT_TYPES.contains(contentType)) {
            throw new BadRequestException("Format d'image invalide. Formats acceptés : JPG, PNG, WEBP.");
        }

        deletePhotoFileIfExists(activite.getPhoto());

        Files.createDirectories(this.activiteUploadsPath);
        String filename = "act_" + id + "_" + System.currentTimeMillis() + ext;
        Path target = this.activiteUploadsPath.resolve(filename).normalize();
        if (!target.startsWith(this.activiteUploadsPath)) {
            throw new IllegalArgumentException("Nom de fichier invalide.");
        }
        Files.write(target, file.getBytes());

        activite.setPhoto("/api/files/activites/" + filename);
        Activite saved = activiteRepository.save(activite);
        return toDTO(saved);
    }

    private void deletePhotoFileIfExists(String photoUrl) {
        if (photoUrl == null || photoUrl.isBlank()) {
            return;
        }
        String relative = photoUrl.trim();
        if (relative.startsWith("/api/files/")) {
            relative = relative.substring("/api/files/".length());
        } else if (relative.startsWith("/uploads/")) {
            relative = relative.substring("/uploads/".length());
        } else if (relative.contains("/api/files/")) {
            relative = relative.substring(relative.indexOf("/api/files/") + "/api/files/".length());
        } else if (relative.contains("/uploads/")) {
            relative = relative.substring(relative.indexOf("/uploads/") + "/uploads/".length());
        } else {
            return;
        }

        if (relative.isBlank() || relative.contains("..")) {
            return;
        }

        try {
            Path filePath = this.uploadsPath.resolve(relative).normalize();
            if (filePath.startsWith(this.uploadsPath)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
            // Ne pas bloquer l'upload si l'ancien fichier ne peut pas être supprimé
        }
    }

    public List<ActiviteDTO> findByStatut(String statut) {
        return activiteRepository.findByStatut(statut).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public List<ActiviteDTO> findPubliees() {
        return activiteRepository.findByStatutAndPublieTrue("ACTIF").stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public ActiviteDTO togglePublication(Long id) {
        Activite activite = activiteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Activité introuvable avec l'id: " + id));
        boolean nouvelEtat = !Boolean.TRUE.equals(activite.getPublie());
        activiteRepository.updatePublie(id, nouvelEtat);
        activite.setPublie(nouvelEtat);
        return toDTO(activite);
    }

    private ActiviteDTO toDTO(Activite a) {
        ActiviteDTO dto = new ActiviteDTO();
        dto.setId(a.getId());
        dto.setPhoto(a.getPhoto());
        dto.setNom(a.getNom());
        dto.setDescription(a.getDescription());
        dto.setSalle(a.getSalle());
        dto.setHoraire(a.getHoraire());
        dto.setDuree(a.getDuree());
        dto.setMaxPersonnes(a.getMaxPersonnes());
        if (a.getMaxPersonnes() != null) {
            int occupees = inscriptionActiviteRepository.countByActiviteIdAndStatutNot(a.getId(), "ANNULEE");
            dto.setPlacesDisponibles(Math.max(0, a.getMaxPersonnes() - occupees));
        }
        dto.setPrix(a.getPrix());
        dto.setNiveau(a.getNiveau());
        dto.setStatut(a.getStatut());
        dto.setPublie(a.getPublie() == null ? true : a.getPublie());
        dto.setCreatedAt(a.getCreatedAt());
        if (a.getCoach() != null) {
            dto.setCoachId(a.getCoach().getId());
            dto.setCoachNom(a.getCoach().getNom() + " " + a.getCoach().getPrenom());
        }
        return dto;
    }

    private Activite toEntity(ActiviteDTO dto) {
        Activite a = new Activite();
        a.setPhoto(dto.getPhoto());
        a.setNom(dto.getNom());
        a.setDescription(dto.getDescription());
        a.setSalle(dto.getSalle());
        a.setHoraire(dto.getHoraire());
        a.setDuree(dto.getDuree());
        a.setMaxPersonnes(dto.getMaxPersonnes());
        a.setPrix(dto.getPrix());
        a.setNiveau(dto.getNiveau());
        a.setStatut(dto.getStatut() != null ? dto.getStatut() : "ACTIF");
        a.setPublie(dto.getPublie() == null ? true : dto.getPublie());
        if (dto.getCoachId() != null) {
            Coach coach = coachRepository.findById(dto.getCoachId()).orElse(null);
            a.setCoach(coach);
        }
        return a;
    }
}

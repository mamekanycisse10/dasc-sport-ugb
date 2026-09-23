package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.EtudiantDTO;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Role;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.InscriptionActiviteRepository;
import com.salle.backend_salle_sport.repository.MessageRepository;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import com.salle.backend_salle_sport.repository.ReservationRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class EtudiantService {

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private InscriptionActiviteRepository inscriptionActiviteRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private PaiementRepository paiementRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${file.upload-dir}")
    private String uploadDir;

    private Path uploadsPath;

    @PostConstruct
    public void init() throws IOException {
        uploadsPath = Paths.get(new File(uploadDir).getAbsolutePath());
        Files.createDirectories(uploadsPath);
    }

    public List<EtudiantDTO> findAll() {
        return etudiantRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public EtudiantDTO findById(Long id) {
        Etudiant etudiant = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'id: " + id));
        return toDTO(etudiant);
    }

    public EtudiantDTO findByEmail(String email) {
        Etudiant etudiant = etudiantRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'email: " + email));
        return toDTO(etudiant);
    }

    @Transactional
    public EtudiantDTO create(EtudiantDTO dto) {
        Etudiant etudiant = toEntity(dto);
        etudiant.setDateInscription(LocalDateTime.now());
        if (etudiant.getStatut() == null) {
            etudiant.setStatut("ACTIF");
        }

        // Create associated Utilisateur with default password if none exists
        if (etudiant.getUtilisateur() == null && dto.getEmail() != null) {
            if (!utilisateurRepository.existsByEmail(dto.getEmail())) {
                Utilisateur utilisateur = new Utilisateur();
                utilisateur.setEmail(dto.getEmail());
                utilisateur.setPassword(passwordEncoder.encode("student123"));
                utilisateur.setRole(Role.ROLE_ETUDIANT);
                utilisateur.setActif(true);
                String typePratiquant = (dto.getTypePratiquant() != null && !dto.getTypePratiquant().isBlank())
                        ? dto.getTypePratiquant() : "ETUDIANT";
                utilisateur.setTypePratiquant(typePratiquant);
                utilisateur = utilisateurRepository.save(utilisateur);
                etudiant.setUtilisateur(utilisateur);
            }
        }

        Etudiant saved = etudiantRepository.save(etudiant);
        return toDTO(saved);
    }

    @Transactional
    public EtudiantDTO update(Long id, EtudiantDTO dto) {
        Etudiant existing = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'id: " + id));

        if (dto.getNom() != null) existing.setNom(dto.getNom());
        if (dto.getPrenom() != null) existing.setPrenom(dto.getPrenom());
        if (dto.getTelephone() != null) existing.setTelephone(dto.getTelephone());
        if (dto.getFaculte() != null) existing.setFaculte(dto.getFaculte());
        if (dto.getDepartement() != null) existing.setDepartement(dto.getDepartement());
        if (dto.getNiveau() != null) existing.setNiveau(dto.getNiveau());
        if (dto.getSexe() != null) existing.setSexe(dto.getSexe());
        if (dto.getPhoto() != null) existing.setPhoto(dto.getPhoto());
        if (dto.getMatricule() != null) existing.setMatricule(dto.getMatricule());
        if (dto.getStatut() != null) existing.setStatut(dto.getStatut());

        Etudiant saved = etudiantRepository.save(existing);
        return toDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        Etudiant etudiant = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'id: " + id));

        inscriptionActiviteRepository.deleteAll(inscriptionActiviteRepository.findByEtudiantId(id));
        paiementRepository.deleteAll(paiementRepository.findByEtudiantIdOrderByCreatedAtDesc(id));
        reservationRepository.deleteAll(reservationRepository.findByEtudiantId(id));
        messageRepository.deleteAll(messageRepository.findByEtudiantIdOrderByDateEnvoiDesc(id));

        etudiantRepository.delete(etudiant);
    }

    public long countActifs() {
        return etudiantRepository.countByStatut("ACTIF");
    }

    public EtudiantDTO uploadPhoto(Long id, MultipartFile file) throws IOException {
        Etudiant etudiant = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'id: " + id));

        // Delete old photo file if present
        if (etudiant.getPhoto() != null) {
            String oldFilename = etudiant.getPhoto()
                    .replace("/api/files/", "")
                    .replace("/uploads/", "");
            Files.deleteIfExists(uploadsPath.resolve(oldFilename));
        }

        // Determine file extension
        String ext = "";
        String original = file.getOriginalFilename();
        if (original != null && original.contains(".")) {
            ext = original.substring(original.lastIndexOf('.'));
        }

        // Write file
        String filename = "etudiant_" + id + "_" + UUID.randomUUID() + ext;
        Files.write(uploadsPath.resolve(filename), file.getBytes());

        etudiant.setPhoto("/api/files/" + filename);
        return toDTO(etudiantRepository.save(etudiant));
    }

    @Transactional
    public EtudiantDTO deletePhoto(Long id) throws IOException {
        Etudiant etudiant = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Etudiant non trouvé avec l'id: " + id));

        if (etudiant.getPhoto() != null) {
            String filename = etudiant.getPhoto()
                    .replace("/api/files/", "")
                    .replace("/uploads/", "");
            Files.deleteIfExists(uploadsPath.resolve(filename));
            etudiant.setPhoto(null);
            etudiantRepository.save(etudiant);
        }
        return toDTO(etudiant);
    }

    private EtudiantDTO toDTO(Etudiant e) {
        EtudiantDTO dto = new EtudiantDTO();
        dto.setId(e.getId());
        dto.setPhoto(e.getPhoto());
        dto.setMatricule(e.getMatricule());
        dto.setNom(e.getNom());
        dto.setPrenom(e.getPrenom());
        dto.setEmail(e.getEmail());
        dto.setTelephone(e.getTelephone());
        dto.setFaculte(e.getFaculte());
        dto.setDepartement(e.getDepartement());
        dto.setNiveau(e.getNiveau());
        dto.setSexe(e.getSexe());
        dto.setDateInscription(e.getDateInscription());
        dto.setStatut(e.getStatut());
        if (e.getUtilisateur() != null && e.getUtilisateur().getTypePratiquant() != null) {
            dto.setTypePratiquant(e.getUtilisateur().getTypePratiquant());
        } else {
            dto.setTypePratiquant("ETUDIANT");
        }
        return dto;
    }

    private Etudiant toEntity(EtudiantDTO dto) {
        Etudiant e = new Etudiant();
        e.setPhoto(dto.getPhoto());
        e.setMatricule(dto.getMatricule());
        e.setNom(dto.getNom());
        e.setPrenom(dto.getPrenom());
        e.setEmail(dto.getEmail());
        e.setTelephone(dto.getTelephone());
        e.setFaculte(dto.getFaculte());
        e.setDepartement(dto.getDepartement());
        e.setNiveau(dto.getNiveau());
        e.setSexe(dto.getSexe());
        e.setStatut(dto.getStatut() != null ? dto.getStatut() : "ACTIF");
        return e;
    }
}

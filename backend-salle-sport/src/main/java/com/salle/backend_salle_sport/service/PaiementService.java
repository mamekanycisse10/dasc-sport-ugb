package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.PaiementDTO;
import com.salle.backend_salle_sport.entity.Activite;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Message;
import com.salle.backend_salle_sport.entity.Paiement;
import com.salle.backend_salle_sport.entity.Reservation;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.exception.BadRequestException;
import com.salle.backend_salle_sport.exception.ForbiddenException;
import com.salle.backend_salle_sport.exception.ResourceNotFoundException;
import com.salle.backend_salle_sport.exception.ConflictException;
import com.salle.backend_salle_sport.repository.ActiviteRepository;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.MessageRepository;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import com.salle.backend_salle_sport.repository.ReservationRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PaiementService {

    @Autowired
    private PaiementRepository paiementRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private ActiviteRepository activiteRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private HistoriqueService historiqueService;

    @Value("${file.upload-dir}")
    private String uploadDir;

    public List<PaiementDTO> findAll() {
        return paiementRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public PaiementDTO findById(Long id) {
        Paiement p = paiementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paiement non trouvé avec l'id: " + id));
        return toDTO(p);
    }

    @Transactional
    public List<PaiementDTO> findByEtudiant(Long etudiantId) {
        return paiementRepository.findByEtudiantIdOrderByCreatedAtDesc(etudiantId).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    /**
     * Retourne les paiements de l'étudiant connecté (résolu à partir du JWT).
     */
    @Transactional(readOnly = true)
    public List<PaiementDTO> findByUtilisateur(String email, Long utilisateurId) {
        Etudiant etudiant = resolveEtudiant(utilisateurId, email);
        if (etudiant == null) return List.of();
        return paiementRepository.findByEtudiantIdOrderByCreatedAtDesc(etudiant.getId()).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    /**
     * Réservé à l'étudiant : confirmation d'un paiement Wave (référence, reçu, commentaire)
     * pour l'un de SES PROPRES paiements. Vérifie la propriété avant toute modification.
     * Aucune validation admin requise : dès que la référence est soumise, le paiement est
     * considéré confirmé et passe immédiatement au statut PAYE (voir contexte : pas d'accès
     * à l'API Wave Business officielle / webhook réel pour une confirmation serveur-à-serveur).
     */
    @Transactional
    public PaiementDTO soumettrePreuve(Long id, String email, Long utilisateurId,
                                        String reference, String commentaire, MultipartFile fichier) {
        Etudiant etudiant = resolveEtudiant(utilisateurId, email);
        if (etudiant == null) {
            throw new ResourceNotFoundException("Étudiant introuvable pour l'utilisateur connecté.");
        }

        Paiement paiement = paiementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paiement non trouvé avec l'id: " + id));

        Etudiant proprietaire = resolveEtudiantDu(paiement);
        if (proprietaire == null || !proprietaire.getId().equals(etudiant.getId())) {
            throw new ForbiddenException("Ce paiement ne vous appartient pas.");
        }

        if (reference == null || reference.isBlank()) {
            throw new BadRequestException("La référence du paiement Wave est obligatoire.");
        }
        paiement.setReference(reference);
        if (commentaire != null && !commentaire.isBlank()) paiement.setCommentaire(commentaire);

        if (fichier != null && !fichier.isEmpty()) {
            paiement.setPreuvePath(enregistrerFichier(fichier));
        }

        paiement.setDatePaiement(LocalDateTime.now());
        paiement.setStatut("PAYE");
        paiement.setModePaiement("WAVE");
        Paiement saved = paiementRepository.save(paiement);

        notifierEtudiant(saved, "Votre paiement a été effectué avec succès.");

        String details = "Paiement de " + (saved.getMontant() != null ? saved.getMontant().intValue() + " FCFA" : "")
                + " confirmé par " + etudiant.getPrenom() + " " + etudiant.getNom()
                + (saved.getMoisConcerne() != null ? " (" + saved.getMoisConcerne() + ")" : "");
        historiqueService.enregistrer(email, "PAIEMENT", "PAIEMENT", saved.getId(), details);

        return toDTO(saved);
    }

    private String enregistrerFichier(MultipartFile fichier) {
        try {
            Path dossier = Paths.get(uploadDir, "preuves");
            Files.createDirectories(dossier);

            String extension = "";
            String nomOriginal = fichier.getOriginalFilename();
            if (nomOriginal != null && nomOriginal.contains(".")) {
                extension = nomOriginal.substring(nomOriginal.lastIndexOf('.'));
            }
            String nomFichier = UUID.randomUUID() + extension;
            Path destination = dossier.resolve(nomFichier);
            Files.copy(fichier.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);

            return "/uploads/preuves/" + nomFichier;
        } catch (IOException e) {
            throw new RuntimeException("Erreur lors de l'enregistrement du fichier: " + e.getMessage(), e);
        }
    }

    /**
     * Résout l'entité Etudiant liée à un utilisateur connecté (mêmes 6 chemins de secours
     * que MessageService, pour rester cohérent avec le reste de l'application).
     */
    private Etudiant resolveEtudiant(Long utilisateurId, String email) {
        if (utilisateurId != null) {
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurIdJpql(utilisateurId);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByUtilisateurId(utilisateurId);
            if (found.isPresent()) return found.get();
        }
        if (email != null) {
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurEmailJpql(email);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByUtilisateurEmail(email);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByEmail(email);
            if (found.isPresent()) return found.get();
            Optional<Utilisateur> u = utilisateurRepository.findByEmail(email);
            if (u.isPresent() && u.get().getId() != null) {
                found = etudiantRepository.findByUtilisateurIdJpql(u.get().getId());
                if (found.isPresent()) return found.get();
            }
        }
        return null;
    }

    @Transactional
    public PaiementDTO create(PaiementDTO dto) {
        if ("INSCRIPTION".equalsIgnoreCase(dto.getTypePaiement()) && dto.getEtudiantId() != null
                && paiementRepository.existsByEtudiantIdAndTypePaiement(dto.getEtudiantId(), "INSCRIPTION")) {
            throw new ConflictException("Cet étudiant a déjà des frais d'inscription enregistrés.");
        }

        Paiement paiement = new Paiement();
        applyCommonFields(paiement, dto);

        if (dto.getReservationId() != null) {
            Reservation reservation = reservationRepository.findById(dto.getReservationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Réservation non trouvée avec l'id: " + dto.getReservationId()));
            paiement.setReservation(reservation);
        }
        if (dto.getEtudiantId() != null) {
            Etudiant etudiant = etudiantRepository.findById(dto.getEtudiantId())
                    .orElseThrow(() -> new ResourceNotFoundException("Étudiant non trouvé avec l'id: " + dto.getEtudiantId()));
            paiement.setEtudiant(etudiant);
        }
        if (dto.getActiviteId() != null) {
            Activite activite = activiteRepository.findById(dto.getActiviteId()).orElse(null);
            paiement.setActivite(activite);
        }

        Paiement saved = paiementRepository.save(paiement);
        return toDTO(saved);
    }

    @Transactional
    public PaiementDTO update(Long id, PaiementDTO dto) {
        Paiement existing = paiementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paiement non trouvé avec l'id: " + id));

        applyCommonFields(existing, dto);

        if (dto.getEtudiantId() != null) {
            Etudiant etudiant = etudiantRepository.findById(dto.getEtudiantId()).orElse(null);
            existing.setEtudiant(etudiant);
        }
        if (dto.getActiviteId() != null) {
            Activite activite = activiteRepository.findById(dto.getActiviteId()).orElse(null);
            existing.setActivite(activite);
        }

        Paiement saved = paiementRepository.save(existing);
        return toDTO(saved);
    }

    private void applyCommonFields(Paiement paiement, PaiementDTO dto) {
        if (dto.getMontant() != null) paiement.setMontant(dto.getMontant());
        if (dto.getStatut() != null) paiement.setStatut(dto.getStatut());
        if (dto.getModePaiement() != null) paiement.setModePaiement(dto.getModePaiement());
        if (dto.getDatePaiement() != null) paiement.setDatePaiement(dto.getDatePaiement());
        if (dto.getReference() != null) paiement.setReference(dto.getReference());
        if (dto.getTypePaiement() != null) paiement.setTypePaiement(dto.getTypePaiement());
        if (dto.getMoisConcerne() != null) paiement.setMoisConcerne(dto.getMoisConcerne());
        if (dto.getDateLimite() != null) paiement.setDateLimite(dto.getDateLimite());
        if (dto.getPreuvePath() != null) paiement.setPreuvePath(dto.getPreuvePath());
        if (dto.getCommentaire() != null) paiement.setCommentaire(dto.getCommentaire());
    }

    private void notifierEtudiant(Paiement p, String texteDecision) {
        Etudiant etudiant = resolveEtudiantDu(p);
        if (etudiant == null) return;

        Message message = new Message();
        message.setEtudiant(etudiant);
        message.setNomExpediteur((etudiant.getNom() + " " + etudiant.getPrenom()).trim());
        message.setEmailExpediteur(etudiant.getEmail());
        message.setSujet("Paiement" + (p.getActivite() != null ? " — " + p.getActivite().getNom() : ""));
        message.setContenu("Paiement de " + (p.getMontant() != null ? p.getMontant().intValue() + " FCFA" : "") +
                (p.getMoisConcerne() != null ? " pour " + p.getMoisConcerne() : "") + ".");
        message.setReponse(texteDecision);
        message.setDateReponse(LocalDateTime.now());
        message.setLu(true);
        message.setLuParEtudiant(false);
        messageRepository.save(message);
    }

    private Etudiant resolveEtudiantDu(Paiement p) {
        if (p.getEtudiant() != null) return p.getEtudiant();
        if (p.getReservation() != null) return p.getReservation().getEtudiant();
        return null;
    }

    @Transactional
    public void delete(Long id) {
        if (!paiementRepository.existsById(id)) {
            throw new ResourceNotFoundException("Paiement non trouvé avec l'id: " + id);
        }
        paiementRepository.deleteById(id);
    }

    public Double getTotalRevenues() {
        Double total = paiementRepository.sumMontantByStatut("PAYE");
        return total != null ? total : 0.0;
    }

    private PaiementDTO toDTO(Paiement p) {
        PaiementDTO dto = new PaiementDTO();
        dto.setId(p.getId());
        dto.setMontant(p.getMontant());
        dto.setStatut(p.getStatut());
        dto.setModePaiement(p.getModePaiement());
        dto.setDatePaiement(p.getDatePaiement());
        dto.setReference(p.getReference());
        dto.setTypePaiement(p.getTypePaiement());
        dto.setMoisConcerne(p.getMoisConcerne());
        dto.setDateLimite(p.getDateLimite());
        dto.setPreuvePath(p.getPreuvePath());
        dto.setCommentaire(p.getCommentaire());
        dto.setMotifRefus(p.getMotifRefus());
        dto.setCreatedAt(p.getCreatedAt());

        if (p.getReservation() != null) {
            dto.setReservationId(p.getReservation().getId());
        }

        Etudiant etudiant = resolveEtudiantDu(p);
        if (etudiant != null) {
            dto.setEtudiantId(etudiant.getId());
            dto.setEtudiantNom(etudiant.getNom());
            dto.setEtudiantPrenom(etudiant.getPrenom());
        }

        Activite activite = p.getActivite() != null ? p.getActivite()
                : (p.getReservation() != null ? p.getReservation().getActivite() : null);
        if (activite != null) {
            dto.setActiviteId(activite.getId());
            dto.setActiviteNom(activite.getNom());
        }

        return dto;
    }
}

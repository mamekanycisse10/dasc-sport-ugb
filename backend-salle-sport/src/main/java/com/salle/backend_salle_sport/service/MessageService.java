package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.MessageDTO;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Message;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.MessageRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import com.salle.backend_salle_sport.util.LangUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MessageService {

    private static final Logger log = LoggerFactory.getLogger(MessageService.class);

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Transactional(readOnly = true)
    public List<MessageDTO> findAll() {
        return messageRepository.findAllByOrderByDateEnvoiDesc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public MessageDTO findById(Long id) {
        Message m = messageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Message non trouvé avec l'id: " + id,
                        "Message not found with id: " + id)));
        return toDTO(m);
    }

    @Transactional
    public MessageDTO createForEtudiant(MessageDTO dto) {
        Message message = new Message();
        message.setSujet(dto.getSujet());
        message.setContenu(dto.getContenu());
        message.setLu(false);

        log.info("[MSG-CREATE] utilisateurId={} emailConnecte={}", dto.getUtilisateurId(), dto.getEmailConnecte());

        // Lookup prioritaire par utilisateur_id (clé primaire — infaillible)
        Etudiant etudiant = resolveEtudiant(dto.getUtilisateurId(), dto.getEmailConnecte());

        if (etudiant != null) {
            log.info("[MSG-CREATE] Etudiant trouvé: id={} nom={} prenom={} email={}",
                    etudiant.getId(), etudiant.getNom(), etudiant.getPrenom(), etudiant.getEmail());
            message.setEtudiant(etudiant);
            String nom = (etudiant.getNom() != null ? etudiant.getNom() : "");
            String prenom = (etudiant.getPrenom() != null ? etudiant.getPrenom() : "");
            message.setNomExpediteur((nom + " " + prenom).trim());
            message.setEmailExpediteur(
                    etudiant.getEmail() != null ? etudiant.getEmail() : dto.getEmailConnecte()
            );
        } else {
            log.warn("[MSG-CREATE] Aucun étudiant trouvé pour utilisateurId={} email={} — fallback email",
                    dto.getUtilisateurId(), dto.getEmailConnecte());
            String emailFallback = dto.getEmailConnecte();
            message.setNomExpediteur(emailFallback != null ? emailFallback : "Anonyme");
            message.setEmailExpediteur(emailFallback);
        }

        log.info("[MSG-CREATE] nomExpediteur={} emailExpediteur={}", message.getNomExpediteur(), message.getEmailExpediteur());

        return toDTO(messageRepository.save(message));
    }

    @Transactional
    public MessageDTO create(MessageDTO dto) {
        Message message = new Message();
        message.setSujet(dto.getSujet());
        message.setContenu(dto.getContenu());
        message.setNomExpediteur(dto.getNomExpediteur());
        message.setEmailExpediteur(dto.getEmailExpediteur());
        message.setLu(false);

        if (dto.getEtudiantId() != null) {
            Etudiant etudiant = etudiantRepository.findById(dto.getEtudiantId()).orElse(null);
            message.setEtudiant(etudiant);
            if (etudiant != null && message.getNomExpediteur() == null) {
                message.setNomExpediteur(etudiant.getNom() + " " + etudiant.getPrenom());
            }
            if (etudiant != null && message.getEmailExpediteur() == null) {
                message.setEmailExpediteur(etudiant.getEmail());
            }
        }

        return toDTO(messageRepository.save(message));
    }

    @Transactional
    public MessageDTO repondre(Long id, String reponse) {
        Message message = messageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Message non trouvé avec l'id: " + id,
                        "Message not found with id: " + id)));
        log.info("[REPONDRE] messageId={} etudiantId={} emailExpediteur={} nomExpediteur={}",
                id,
                message.getEtudiant() != null ? message.getEtudiant().getId() : "NULL",
                message.getEmailExpediteur(),
                message.getNomExpediteur());
        message.setReponse(reponse);
        message.setDateReponse(LocalDateTime.now());
        message.setLu(true);
        message.setLuParEtudiant(false);
        return toDTO(messageRepository.save(message));
    }

    @Transactional
    public MessageDTO markAsLu(Long id) {
        Message message = messageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Message non trouvé avec l'id: " + id,
                        "Message not found with id: " + id)));
        message.setLu(true);
        return toDTO(messageRepository.save(message));
    }

    @Transactional
    public MessageDTO markAsLuParEtudiant(Long id) {
        Message message = messageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Message non trouvé avec l'id: " + id,
                        "Message not found with id: " + id)));
        message.setLuParEtudiant(true);
        return toDTO(messageRepository.save(message));
    }

    @Transactional
    public void delete(Long id) {
        if (!messageRepository.existsById(id)) {
            throw new RuntimeException(LangUtil.pick(
                    "Message non trouvé avec l'id: " + id,
                    "Message not found with id: " + id));
        }
        messageRepository.deleteById(id);
    }

    public long countNonLus() {
        return messageRepository.countByLu(false);
    }

    /**
     * Retourne les messages d'un étudiant connecté.
     * Utilise l'ID Utilisateur comme lookup principal (fiable) et l'email comme fallback.
     */
    @Transactional(readOnly = true)
    public List<MessageDTO> findByUtilisateur(String email, Long utilisateurId) {
        log.info("[MES-MESSAGES] email={} utilisateurId={}", email, utilisateurId);
        Etudiant etudiant = resolveEtudiant(utilisateurId, email);

        Map<Long, Message> map = new LinkedHashMap<>();

        if (etudiant != null) {
            log.info("[MES-MESSAGES] Etudiant résolu: id={} etudiantEmail={}", etudiant.getId(), etudiant.getEmail());

            // 1. Lien FK direct etudiant_id — source de vérité principale
            List<Message> byId = messageRepository.findByEtudiantIdOrderByDateEnvoiDesc(etudiant.getId());
            log.info("[MES-MESSAGES] Messages par etudiant_id={}: {} résultats", etudiant.getId(), byId.size());
            byId.forEach(m -> map.put(m.getId(), m));

            // 2. Anciens messages stockés avec l'email de la table etudiants
            if (etudiant.getEmail() != null) {
                List<Message> byEtudiantEmail = messageRepository.findByEmailExpediteurOrderByDateEnvoiDesc(etudiant.getEmail());
                log.info("[MES-MESSAGES] Messages par etudiant.email={}: {} résultats", etudiant.getEmail(), byEtudiantEmail.size());
                byEtudiantEmail.forEach(m -> map.putIfAbsent(m.getId(), m));
            }

            // 3. Anciens messages stockés avec l'email de connexion (utilisateur.email),
            //    seulement si différent de etudiant.email pour éviter doublons
            String loginEmail = etudiant.getUtilisateur() != null ? etudiant.getUtilisateur().getEmail() : null;
            if (loginEmail != null && !loginEmail.equals(etudiant.getEmail())) {
                List<Message> byLoginEmail = messageRepository.findByEmailExpediteurOrderByDateEnvoiDesc(loginEmail);
                log.info("[MES-MESSAGES] Messages par utilisateur.email={}: {} résultats", loginEmail, byLoginEmail.size());
                byLoginEmail.forEach(m -> map.putIfAbsent(m.getId(), m));
            }

        } else {
            // Aucun étudiant trouvé : fallback sur l'email JWT uniquement
            log.warn("[MES-MESSAGES] Aucun étudiant résolu pour utilisateurId={} email={}", utilisateurId, email);
            if (email != null) {
                List<Message> byJwtEmail = messageRepository.findByEmailExpediteurOrderByDateEnvoiDesc(email);
                log.info("[MES-MESSAGES] Fallback JWT email={}: {} résultats", email, byJwtEmail.size());
                byJwtEmail.forEach(m -> map.put(m.getId(), m));
            }
        }

        log.info("[MES-MESSAGES] Total messages retournés: {}", map.size());
        return map.values().stream()
                .sorted(Comparator.comparing(Message::getDateEnvoi, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // ── helpers ─────────────────────────────────────────────────────────────────

    /**
     * Résout l'entité Etudiant liée à un utilisateur connecté.
     * Essaie 6 chemins différents par ordre de fiabilité.
     */
    private Etudiant resolveEtudiant(Long utilisateurId, String email) {
        // 1. JPQL explicite par utilisateur_id
        if (utilisateurId != null) {
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurIdJpql(utilisateurId);
            if (found.isPresent()) return found.get();
            // 2. Méthode dérivée Spring Data (fallback)
            found = etudiantRepository.findByUtilisateurId(utilisateurId);
            if (found.isPresent()) return found.get();
        }
        if (email != null) {
            // 3. JPQL explicite par email du Utilisateur
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurEmailJpql(email);
            if (found.isPresent()) return found.get();
            // 4. Méthode dérivée par utilisateur.email
            found = etudiantRepository.findByUtilisateurEmail(email);
            if (found.isPresent()) return found.get();
            // 5. Par Etudiant.email directement
            found = etudiantRepository.findByEmail(email);
            if (found.isPresent()) return found.get();
            // 6. Trouver Utilisateur par email → chercher Etudiant par son ID
            Optional<Utilisateur> u = utilisateurRepository.findByEmail(email);
            if (u.isPresent() && u.get().getId() != null) {
                found = etudiantRepository.findByUtilisateurIdJpql(u.get().getId());
                if (found.isPresent()) return found.get();
            }
        }
        return null;
    }

    private MessageDTO toDTO(Message m) {
        MessageDTO dto = new MessageDTO();
        dto.setId(m.getId());
        dto.setNomExpediteur(m.getNomExpediteur());
        dto.setEmailExpediteur(m.getEmailExpediteur());
        dto.setSujet(m.getSujet());
        dto.setContenu(m.getContenu());
        dto.setDateEnvoi(m.getDateEnvoi());
        dto.setReponse(m.getReponse());
        dto.setDateReponse(m.getDateReponse());
        dto.setLu(m.getLu());
        dto.setLuParEtudiant(m.getLuParEtudiant());
        if (m.getEtudiant() != null) {
            dto.setEtudiantId(m.getEtudiant().getId());
            dto.setMatricule(m.getEtudiant().getMatricule());
        }
        return dto;
    }
}

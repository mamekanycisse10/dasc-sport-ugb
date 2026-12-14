package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.ReservationDTO;
import com.salle.backend_salle_sport.entity.Activite;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Message;
import com.salle.backend_salle_sport.entity.Reservation;
import com.salle.backend_salle_sport.repository.ActiviteRepository;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.MessageRepository;
import com.salle.backend_salle_sport.repository.ReservationRepository;
import com.salle.backend_salle_sport.util.LangUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReservationService {

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private ActiviteRepository activiteRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private HistoriqueService historiqueService;

    @Transactional(readOnly = true)
    public List<ReservationDTO> findAll() {
        return reservationRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ReservationDTO findById(Long id) {
        Reservation r = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Réservation non trouvée avec l'id: " + id,
                        "Reservation not found with id: " + id)));
        return toDTO(r);
    }

    @Transactional
    public ReservationDTO create(ReservationDTO dto) {
        Etudiant etudiant = null;
        if (dto.getEtudiantId() != null) {
            etudiant = etudiantRepository.findById(dto.getEtudiantId())
                    .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                            "Étudiant non trouvé avec l'id: " + dto.getEtudiantId(),
                            "Student not found with id: " + dto.getEtudiantId())));
        }

        Activite activite = null;
        if (dto.getActiviteId() != null) {
            activite = activiteRepository.findById(dto.getActiviteId()).orElse(null);
        }

        Reservation reservation = new Reservation();
        reservation.setEtudiant(etudiant);
        reservation.setActivite(activite);
        reservation.setStatut("EN_ATTENTE");
        reservation.setNotes(dto.getNotes());
        reservation.setOrganisation(dto.getOrganisation());
        reservation.setTypeEspace(dto.getTypeEspace());
        reservation.setDateDebut(dto.getDateDebut());
        reservation.setDateFin(dto.getDateFin());

        Reservation saved = reservationRepository.save(reservation);
        String acteur = etudiant != null ? etudiant.getEmail() : "admin";
        String detail = "Réservation espace: " + (dto.getTypeEspace() != null ? dto.getTypeEspace() : "");
        historiqueService.enregistrer(acteur, "RESERVATION", "RESERVATION", saved.getId(), detail);
        return toDTO(saved);
    }

    @Transactional
    public ReservationDTO update(Long id, ReservationDTO dto) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Réservation non trouvée avec l'id: " + id,
                        "Reservation not found with id: " + id)));

        if (dto.getOrganisation() != null) reservation.setOrganisation(dto.getOrganisation());
        if (dto.getTypeEspace() != null) reservation.setTypeEspace(dto.getTypeEspace());
        if (dto.getDateDebut() != null) reservation.setDateDebut(dto.getDateDebut());
        if (dto.getDateFin() != null) reservation.setDateFin(dto.getDateFin());
        if (dto.getNotes() != null) reservation.setNotes(dto.getNotes());

        Reservation saved = reservationRepository.save(reservation);
        String acteur = reservation.getEtudiant() != null ? reservation.getEtudiant().getEmail() : "admin";
        historiqueService.enregistrer(acteur, "MODIFICATION", "RESERVATION", id, "Réservation modifiée");
        return toDTO(saved);
    }

    /**
     * Réservé à l'étudiant : annulation de sa propre réservation. N'envoie pas de notification
     * (c'est l'étudiant lui-même qui est à l'origine de l'action).
     */
    @Transactional
    public ReservationDTO annuler(Long id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Réservation non trouvée avec l'id: " + id,
                        "Reservation not found with id: " + id)));
        reservation.setStatut("ANNULEE");
        Reservation saved = reservationRepository.save(reservation);
        String acteur = reservation.getEtudiant() != null ? reservation.getEtudiant().getEmail() : "admin";
        historiqueService.enregistrer(acteur, "MODIFICATION", "RESERVATION", id, "Réservation annulée par l'étudiant");
        return toDTO(saved);
    }

    /**
     * Réservé à l'administration : validation d'une demande de réservation.
     * Notifie automatiquement l'étudiant (visible dans "Mes Messages", avec badge non-lu).
     */
    @Transactional
    public ReservationDTO valider(Long id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Réservation non trouvée avec l'id: " + id,
                        "Reservation not found with id: " + id)));
        reservation.setStatut("VALIDEE");
        Reservation saved = reservationRepository.save(reservation);
        String name = libelle(saved);
        String decision = LangUtil.pick(
                "Bonne nouvelle ! Votre réservation \"" + name + "\" a été validée par l'administration. Vous pouvez profiter de l'espace réservé aux horaires convenus.",
                "Good news! Your reservation \"" + name + "\" has been approved by the administration. You can enjoy the reserved space during the agreed hours."
        );
        notifierEtudiant(saved, decision);
        historiqueService.enregistrer("admin", "MODIFICATION", "RESERVATION", id, "Réservation validée");
        return toDTO(saved);
    }

    /**
     * Réservé à l'administration : refus d'une demande de réservation.
     * Notifie automatiquement l'étudiant (visible dans "Mes Messages", avec badge non-lu).
     */
    @Transactional
    public ReservationDTO refuser(Long id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(LangUtil.pick(
                        "Réservation non trouvée avec l'id: " + id,
                        "Reservation not found with id: " + id)));
        reservation.setStatut("REFUSEE");
        Reservation saved = reservationRepository.save(reservation);
        String name = libelle(saved);
        String decision = LangUtil.pick(
                "Votre réservation \"" + name + "\" a été refusée par l'administration. Contactez-nous pour plus d'informations.",
                "Your reservation \"" + name + "\" has been declined by the administration. Please contact us for more information."
        );
        notifierEtudiant(saved, decision);
        historiqueService.enregistrer("admin", "MODIFICATION", "RESERVATION", id, "Réservation refusée");
        return toDTO(saved);
    }

    /**
     * Crée automatiquement un message "répondu" par l'administration, visible par l'étudiant
     * dans sa messagerie (badge de messages non lus inclus), pour l'informer de la décision
     * prise sur sa demande de réservation.
     */
    private void notifierEtudiant(Reservation r, String texteDecision) {
        if (r.getEtudiant() == null) return;

        Message message = new Message();
        message.setEtudiant(r.getEtudiant());
        message.setNomExpediteur((r.getEtudiant().getNom() + " " + r.getEtudiant().getPrenom()).trim());
        message.setEmailExpediteur(r.getEtudiant().getEmail());
        String espace = r.getTypeEspace() != null ? r.getTypeEspace() : LangUtil.pick("un espace", "a space");
        String dates = (r.getDateDebut() != null ? LangUtil.pick(", du ", ", from ") + r.getDateDebut() + LangUtil.pick(" au ", " to ") + r.getDateFin() : "");
        message.setSujet(LangUtil.pick("Réservation d'espace — ", "Space reservation — ") + libelle(r));
        message.setContenu(LangUtil.pick("Demande de réservation pour ", "Space reservation request for ") + espace + dates + ".");
        message.setReponse(texteDecision);
        message.setDateReponse(LocalDateTime.now());
        message.setLu(true);
        message.setLuParEtudiant(false);
        messageRepository.save(message);
    }

    private String libelle(Reservation r) {
        return r.getOrganisation() != null && !r.getOrganisation().isBlank() ? r.getOrganisation() : "#" + r.getId();
    }

    @Transactional
    public void delete(Long id) {
        if (!reservationRepository.existsById(id)) {
            throw new RuntimeException(LangUtil.pick(
                    "Réservation non trouvée avec l'id: " + id,
                    "Reservation not found with id: " + id));
        }
        reservationRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<ReservationDTO> findByEtudiant(Long etudiantId) {
        return reservationRepository.findByEtudiantId(etudiantId).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReservationDTO> findByStatut(String statut) {
        return reservationRepository.findByStatut(statut).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    private ReservationDTO toDTO(Reservation r) {
        ReservationDTO dto = new ReservationDTO();
        dto.setId(r.getId());
        dto.setDateReservation(r.getDateReservation());
        dto.setStatut(r.getStatut());
        dto.setNotes(r.getNotes());
        if (r.getEtudiant() != null) {
            dto.setEtudiantId(r.getEtudiant().getId());
            dto.setEtudiantNom(r.getEtudiant().getNom());
            dto.setEtudiantPrenom(r.getEtudiant().getPrenom());
        }
        if (r.getActivite() != null) {
            dto.setActiviteId(r.getActivite().getId());
            dto.setActiviteNom(r.getActivite().getNom());
            dto.setActiviteSalle(r.getActivite().getSalle());
        }
        dto.setOrganisation(r.getOrganisation());
        dto.setTypeEspace(r.getTypeEspace());
        dto.setDateDebut(r.getDateDebut());
        dto.setDateFin(r.getDateFin());
        return dto;
    }
}

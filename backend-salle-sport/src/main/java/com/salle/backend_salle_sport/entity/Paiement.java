package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "paiements")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Paiement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Historique : paiement lié à une réservation de salle/terrain (optionnel désormais).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reservation_id", nullable = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Reservation reservation;

    // Paiement d'abonnement/mensualité : lien direct étudiant + activité (indépendant d'une réservation).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "etudiant_id", nullable = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Etudiant etudiant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activite_id", nullable = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Activite activite;

    @Column(name = "type_paiement")
    private String typePaiement; // INSCRIPTION, MENSUALITE

    @Column(name = "mois_concerne")
    private String moisConcerne; // ex: "2026-08"

    @Column(name = "date_limite")
    private LocalDateTime dateLimite;

    @Column(nullable = false)
    private Double montant;

    @Column
    @Builder.Default
    private String statut = "EN_ATTENTE"; // EN_ATTENTE, PAYE, REFUSE, ANNULE

    @Column(name = "mode_paiement")
    private String modePaiement;

    @Column(name = "date_paiement")
    private LocalDateTime datePaiement;

    @Column
    private String reference;

    @Column(name = "preuve_path")
    private String preuvePath;

    @Column(columnDefinition = "TEXT")
    private String commentaire;

    @Column(name = "motif_refus")
    private String motifRefus;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (statut == null) {
            statut = "EN_ATTENTE";
        }
    }
}

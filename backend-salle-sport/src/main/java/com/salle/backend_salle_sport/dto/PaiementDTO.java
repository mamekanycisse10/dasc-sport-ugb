package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaiementDTO {
    private Long id;
    private Long reservationId;
    private Long etudiantId;
    private String etudiantNom;
    private String etudiantPrenom;
    private Long activiteId;
    private String activiteNom;
    private String typePaiement;
    private String moisConcerne;
    private LocalDateTime dateLimite;
    private Double montant;
    private String statut;
    private String modePaiement;
    private LocalDateTime datePaiement;
    private String reference;
    private String preuvePath;
    private String commentaire;
    private String motifRefus;
    private LocalDateTime createdAt;
}

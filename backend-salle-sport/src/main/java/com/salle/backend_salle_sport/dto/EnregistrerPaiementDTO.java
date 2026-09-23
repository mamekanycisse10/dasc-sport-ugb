package com.salle.backend_salle_sport.dto;

import lombok.Data;

@Data
public class EnregistrerPaiementDTO {
    private Long etudiantId;
    private String moisConcerne;   // "YYYY-MM"
    private Double montant;
    private String modePaiement;   // ESPECES | WAVE | ORANGE_MONEY | CHEQUE
    private String reference;
    private String commentaire;
}

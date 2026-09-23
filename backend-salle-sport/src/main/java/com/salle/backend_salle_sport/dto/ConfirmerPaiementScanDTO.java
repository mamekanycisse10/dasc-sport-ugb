package com.salle.backend_salle_sport.dto;

import lombok.Data;

@Data
public class ConfirmerPaiementScanDTO {
    private String moisConcerne;    // "YYYY-MM"
    private Double montant;
    private String reference;       // référence transaction Wave (obligatoire)
    private String commentaire;
    private String modePaiement;    // "WAVE" par défaut si absent
}

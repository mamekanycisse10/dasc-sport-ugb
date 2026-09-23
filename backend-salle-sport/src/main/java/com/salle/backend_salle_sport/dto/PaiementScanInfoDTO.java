package com.salle.backend_salle_sport.dto;

import lombok.Data;

@Data
public class PaiementScanInfoDTO {
    private String moisConcerne;        // "YYYY-MM"
    private int mois;
    private int annee;
    private Double montant;
    private String statut;              // PAYE | EN_ATTENTE | FUTUR
    private Long paiementId;
    private String dateLimite;          // ISO "2026-08-31T23:59:59"
    private String reference;           // référence Wave si déjà soumise
    // Étudiant
    private String etudiantNom;
    private String etudiantPrenom;
    private String etudiantEmail;
    // Wave payment info
    private String qrCodeWaveImage;     // base64 du QR Wave marchand pour ce montant
    private String numeroWave;
    private String beneficiaire;
}

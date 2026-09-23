package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MoisStatutDTO {
    private int mois;           // 1-12
    private int annee;
    private String moisConcerne; // "2026-08"
    private Long paiementId;
    /** "PAYE" | "EN_ATTENTE" | "FUTUR" */
    private String statut;
    private Double montant;
    private LocalDateTime datePaiement;
    private String modePaiement;
    private String reference;
    private LocalDateTime dateLimite;
    private boolean dateDepassee;
}

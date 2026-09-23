package com.salle.backend_salle_sport.dto;

import lombok.Data;

@Data
public class MensualiteStatsDTO {
    private String moisConcerne;
    private int totalMembres;
    private long payesCount;
    private long impayesCount;
    private long futurCount;
    private double montantEncaisse;
    private double montantRestant;
    private double tauxPaiement;
}

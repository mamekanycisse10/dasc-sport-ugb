package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStats {
    private long totalEtudiants;
    private long etudiantsActifs;
    private long totalActivites;
    private long totalReservations;
    private long reservationsEnAttente;
    private long totalMessages;
    private long messagesNonLus;
    private long totalAnnonces;
    private Double revenusTotal;
    private long totalCoachs;
}

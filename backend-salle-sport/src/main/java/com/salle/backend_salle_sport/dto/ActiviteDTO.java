package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActiviteDTO {
    private Long id;
    private String photo;
    private String nom;
    private String description;
    private Long coachId;
    private String coachNom;
    private String salle;
    private String horaire;
    private Integer duree;
    private Integer maxPersonnes;
    private Integer placesDisponibles;
    private Double prix;
    private String niveau;
    private String statut;
    private Boolean publie;
    private LocalDateTime createdAt;
}

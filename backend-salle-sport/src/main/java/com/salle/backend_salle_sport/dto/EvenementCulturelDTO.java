package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class EvenementCulturelDTO {
    private Long id;
    private String titre;
    private String description;
    private String categorie;
    private String imageUrl;
    private String date;        // "yyyy-MM-dd" ou null — String évite les erreurs de désérialisation
    private String heureDebut;
    private String heureFin;
    private String lieu;
    private String organisateur;
    private Double prix;
    private Integer maxPlaces;
    private Integer placesDisponibles;
    private Boolean inscriptionRequise;
    private Boolean publie;
    private LocalDateTime createdAt;
}

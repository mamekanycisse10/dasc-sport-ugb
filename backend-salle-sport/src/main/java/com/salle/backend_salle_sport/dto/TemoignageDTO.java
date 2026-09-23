package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TemoignageDTO {
    private Long id;
    private Long utilisateurId;
    private String nom;
    private String prenom;
    private String activite;
    private Integer note;
    private String commentaire;
    private String statut;
    private LocalDateTime dateCreation;
}

package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CoachDTO {
    private Long id;
    private String photo;
    private String nom;
    private String prenom;
    private String specialite;
    private String experience;
    private String email;
    private String telephone;
    private String statut;
    private Boolean publie;
}

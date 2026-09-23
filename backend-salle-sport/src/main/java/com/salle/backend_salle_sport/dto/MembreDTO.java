package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MembreDTO {

    private Long id;
    private String nom;
    private String prenom;
    private String telephone;
    private String email;
    private String statut;
}

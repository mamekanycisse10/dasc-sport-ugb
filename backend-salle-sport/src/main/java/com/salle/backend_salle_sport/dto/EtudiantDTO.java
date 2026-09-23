package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EtudiantDTO {
    private Long id;
    private String photo;
    private String matricule;
    private String nom;
    private String prenom;
    private String email;
    private String telephone;
    private String faculte;
    private String departement;
    private String niveau;
    private String sexe;
    private LocalDateTime dateInscription;
    private String statut;
    private String typePratiquant;
}

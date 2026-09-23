package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {
    private String nom;
    private String prenom;
    private String email;
    private String password;
    private String telephone;
    private String sexe;
    private String typePratiquant; // ETUDIANT, ENSEIGNANT, PERSONNEL_ADMINISTRATIF, EXTERNE
    // Champs académiques (uniquement pour les étudiants)
    private String matricule;
    private String faculte;
    private String departement;
    private String niveau;
}

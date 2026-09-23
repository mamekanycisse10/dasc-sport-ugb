package com.salle.backend_salle_sport.dto;

import lombok.Data;

@Data
public class CarteMembreDTO {
    private Long id;
    private String numeroMembre;               // "MEMBRE-DASC-000123"
    private String type;                        // "ETUDIANT" | "AUTRE"
    private String typePratiquant;              // libellé lisible
    private String nom;
    private String prenom;
    private String email;
    private String telephone;
    private String photo;                       // chemin relatif /uploads/...
    private String matricule;
    private String faculte;
    private String departement;
    private String niveau;
    private String sexe;                        // M | F (détermine la couleur de la carte)
    private String statut;                      // ACTIF | INACTIF | SUSPENDU
    private String validite;                    // ACTIVE | EXPIREE | INACTIVE
    private String dateInscription;             // yyyy-MM-dd
    private String activitePrincipale;
    private String derniereMensualite;          // "2026-08"
    private String derniereMensualiteStatut;    // PAYE | EN_ATTENTE
    private String qrCodeToken;                 // UUID persistant en base
    private String qrCodeImage;                 // data:image/png;base64,...
}

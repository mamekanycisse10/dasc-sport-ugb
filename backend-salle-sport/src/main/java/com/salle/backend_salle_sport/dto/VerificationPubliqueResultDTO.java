package com.salle.backend_salle_sport.dto;

import lombok.Builder;
import lombok.Data;

/**
 * Résultat renvoyé par l'endpoint public GET /api/public/verification.
 * Ne contient que les informations nécessaires à l'affichage public (pas de données sensibles).
 */
@Data
@Builder
public class VerificationPubliqueResultDTO {

    private boolean valide;
    private String motifInvalidite;   // null si valide

    // Infos d'identification affichées à l'agent
    private String nom;
    private String prenom;
    private String numeroMembre;
    private String typePratiquant;
    private String type;              // ETUDIANT | AUTRE
    private String statut;            // ACTIF | INACTIF | SUSPENDU
    private String validiteCarte;     // ACTIVE | EXPIREE | INACTIVE
    private String photo;             // chemin relatif /uploads/...
    private String sexe;              // M | F (couleur de la carte)
    private String faculte;
    private String niveau;
    private String dateVerification;  // ISO-8601
}

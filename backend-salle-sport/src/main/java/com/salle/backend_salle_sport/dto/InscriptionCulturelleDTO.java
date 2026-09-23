package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class InscriptionCulturelleDTO {
    private Long id;
    private Long etudiantId;
    private String etudiantNom;
    private String etudiantPrenom;
    private String etudiantEmail;
    private String etudiantPhoto;
    private Long evenementId;
    private String evenementTitre;
    private String evenementCategorie;
    private String evenementDate;
    private Integer nbPlaces;
    private String statut;
    private LocalDateTime createdAt;
}

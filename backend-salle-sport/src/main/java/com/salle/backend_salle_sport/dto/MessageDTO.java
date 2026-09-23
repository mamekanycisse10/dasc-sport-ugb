package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MessageDTO {
    private Long id;
    private Long etudiantId;
    private String nomExpediteur;
    private String emailExpediteur;
    private String sujet;
    private String contenu;
    private LocalDateTime dateEnvoi;
    private String reponse;
    private LocalDateTime dateReponse;
    private Boolean lu;
    private Boolean luParEtudiant;
    private String matricule;
    private String emailConnecte;   // non persisté — email JWT pour lookup fallback
    private Long utilisateurId;     // non persisté — ID Utilisateur pour lookup principal
}

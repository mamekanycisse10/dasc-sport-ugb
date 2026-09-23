package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.util.List;

@Data
public class MensualiteSuiviDTO {
    private Long etudiantId;
    private String etudiantNom;
    private String etudiantPrenom;
    private String etudiantEmail;
    private String etudiantPhoto;
    private List<MoisStatutDTO> moisStatuts; // 12 éléments, Jan=1 … Déc=12
}

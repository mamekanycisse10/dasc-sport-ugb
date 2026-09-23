package com.salle.backend_salle_sport.dto;

import lombok.Data;
import java.util.List;

@Data
public class MesMensualitesDTO {
    private String etudiantNom;
    private String etudiantPrenom;
    private String etudiantEmail;
    private int annee;
    private String numeroWave;
    private String beneficiaire;
    private List<PaiementScanInfoDTO> mensualites;
}

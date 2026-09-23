package com.salle.backend_salle_sport.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VerificationResultDTO {
    private boolean accesAutorise;
    private String motifRefus;
    private CarteMembreDTO carte;
    private Long verificationId;
}

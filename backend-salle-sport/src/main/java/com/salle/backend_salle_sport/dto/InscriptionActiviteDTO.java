package com.salle.backend_salle_sport.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor
public class InscriptionActiviteDTO {
    private Long id;
    private Long etudiantId;
    private String etudiantNom;
    private String etudiantPrenom;
    private String etudiantEmail;
    private String etudiantPhoto;
    private String etudiantFaculte;
    private String etudiantMatricule;
    private Long activiteId;
    private String activiteNom;
    private Double activitePrix;
    private String statut;
    private String etudiantTypePratiquant;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;
}

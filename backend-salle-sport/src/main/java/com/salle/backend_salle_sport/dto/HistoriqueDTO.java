package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class HistoriqueDTO {
    private Long id;
    private String utilisateurEmail;
    private String action;
    private String entite;
    private Long entiteId;
    private String details;
    private LocalDateTime dateAction;
}

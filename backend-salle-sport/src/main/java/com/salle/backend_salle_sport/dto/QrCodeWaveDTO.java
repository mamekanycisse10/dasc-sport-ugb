package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QrCodeWaveDTO {
    private Long id;
    private Double montant;
    private String image;
    private LocalDateTime updatedAt;
}

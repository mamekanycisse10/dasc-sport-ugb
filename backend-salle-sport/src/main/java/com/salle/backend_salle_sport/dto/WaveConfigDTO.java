package com.salle.backend_salle_sport.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WaveConfigDTO {
    private Long id;
    private String numeroWave;
    private String beneficiaire;
    private LocalDateTime updatedAt;
}

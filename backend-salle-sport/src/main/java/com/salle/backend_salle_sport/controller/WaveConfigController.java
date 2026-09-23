package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.WaveConfigDTO;
import com.salle.backend_salle_sport.service.WaveConfigService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wave-config")
public class WaveConfigController {

    @Autowired
    private WaveConfigService service;

    // Public : le numéro Wave doit être visible par les étudiants sur leur page Paiement.
    @GetMapping
    public ResponseEntity<WaveConfigDTO> get() {
        return ResponseEntity.ok(service.getConfig());
    }

    // Réservé à l'administration (voir SecurityConfig).
    @PutMapping
    public ResponseEntity<WaveConfigDTO> update(@RequestBody WaveConfigDTO dto) {
        return ResponseEntity.ok(service.update(dto.getNumeroWave(), dto.getBeneficiaire()));
    }
}

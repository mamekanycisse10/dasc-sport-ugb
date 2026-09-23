package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.QrCodeWaveDTO;
import com.salle.backend_salle_sport.service.QrCodeWaveService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/qr-codes-wave")
public class QrCodeWaveController {

    @Autowired
    private QrCodeWaveService service;

    // Public : les QR Codes doivent être visibles par les étudiants sur leur page Paiement.
    @GetMapping
    public ResponseEntity<List<QrCodeWaveDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    // Réservé à l'administration (voir SecurityConfig).
    @PostMapping
    public ResponseEntity<QrCodeWaveDTO> create(@RequestBody QrCodeWaveDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QrCodeWaveDTO> update(@PathVariable Long id, @RequestBody QrCodeWaveDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

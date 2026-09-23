package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.MembreDTO;
import com.salle.backend_salle_sport.service.MembreService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/membres")
public class MembreController {

    @Autowired
    private MembreService membreService;

    /**
     * GET /api/membres - Récupère tous les membres
     */
    @GetMapping
    public ResponseEntity<List<MembreDTO>> getAllMembres() {
        List<MembreDTO> membres = membreService.getAllMembres();
        return ResponseEntity.ok(membres);
    }

    /**
     * GET /api/membres/{id} - Récupère un membre par ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<MembreDTO> getMembreById(@PathVariable Long id) {
        MembreDTO membre = membreService.getMembreById(id);
        return ResponseEntity.ok(membre);
    }

    /**
     * POST /api/membres - Crée un nouveau membre
     */
    @PostMapping
    public ResponseEntity<MembreDTO> createMembre(@RequestBody MembreDTO membreDTO) {
        MembreDTO createdMembre = membreService.createMembre(membreDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdMembre);
    }

    /**
     * PUT /api/membres/{id} - Met à jour un membre existant
     */
    @PutMapping("/{id}")
    public ResponseEntity<MembreDTO> updateMembre(
            @PathVariable Long id,
            @RequestBody MembreDTO membreDTO) {
        MembreDTO updatedMembre = membreService.updateMembre(id, membreDTO);
        return ResponseEntity.ok(updatedMembre);
    }

    /**
     * DELETE /api/membres/{id} - Supprime un membre
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMembre(@PathVariable Long id) {
        membreService.deleteMembre(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * GET /api/membres/stats/actifs - Compte les membres actifs
     */
    @GetMapping("/stats/actifs")
    public ResponseEntity<Long> countMembresActifs() {
        Long count = membreService.countMembresActifs();
        return ResponseEntity.ok(count);
    }
}

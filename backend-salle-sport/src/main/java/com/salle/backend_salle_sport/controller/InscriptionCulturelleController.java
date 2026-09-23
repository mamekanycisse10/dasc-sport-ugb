package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.InscriptionCulturelleDTO;
import com.salle.backend_salle_sport.service.InscriptionCulturelleService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inscriptions-culturelles")
public class InscriptionCulturelleController {

    @Autowired
    private InscriptionCulturelleService service;

    @GetMapping
    public ResponseEntity<List<InscriptionCulturelleDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/etudiant/{etudiantId}")
    public ResponseEntity<List<InscriptionCulturelleDTO>> findByEtudiant(@PathVariable Long etudiantId) {
        return ResponseEntity.ok(service.findByEtudiant(etudiantId));
    }

    @GetMapping("/evenement/{evenementId}")
    public ResponseEntity<List<InscriptionCulturelleDTO>> findByEvenement(@PathVariable Long evenementId) {
        return ResponseEntity.ok(service.findByEvenement(evenementId));
    }

    @PostMapping
    public ResponseEntity<?> inscrire(@RequestBody Map<String, Object> body) {
        try {
            Long etudiantId = Long.valueOf(body.get("etudiantId").toString());
            Long evenementId = Long.valueOf(body.get("evenementId").toString());
            Integer nbPlaces = body.containsKey("nbPlaces") ? Integer.valueOf(body.get("nbPlaces").toString()) : 1;
            return ResponseEntity.status(HttpStatus.CREATED).body(service.inscrire(etudiantId, evenementId, nbPlaces));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{id}/statut")
    public ResponseEntity<InscriptionCulturelleDTO> updateStatut(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.updateStatut(id, body.get("statut")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> annuler(@PathVariable Long id) {
        service.annuler(id);
        return ResponseEntity.noContent().build();
    }
}

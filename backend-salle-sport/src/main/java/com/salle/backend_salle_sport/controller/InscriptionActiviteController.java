package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.InscriptionActiviteDTO;
import com.salle.backend_salle_sport.service.InscriptionActiviteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inscriptions")
public class InscriptionActiviteController {

    @Autowired private InscriptionActiviteService service;

    @PostMapping
    public ResponseEntity<?> inscrire(@RequestBody Map<String, Long> body) {
        try {
            InscriptionActiviteDTO dto = service.inscrire(body.get("etudiantId"), body.get("activiteId"));
            return ResponseEntity.status(HttpStatus.CREATED).body(dto);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/etudiant/{etudiantId}")
    public ResponseEntity<List<InscriptionActiviteDTO>> findByEtudiant(@PathVariable Long etudiantId) {
        return ResponseEntity.ok(service.findByEtudiant(etudiantId));
    }

    @GetMapping
    public ResponseEntity<List<InscriptionActiviteDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @PutMapping("/{id}/statut")
    public ResponseEntity<InscriptionActiviteDTO> updateStatut(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.updateStatut(id, body.get("statut")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> annuler(@PathVariable Long id) {
        service.annuler(id);
        return ResponseEntity.noContent().build();
    }
}

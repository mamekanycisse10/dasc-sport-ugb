package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.PaiementDTO;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.service.PaiementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/paiements")
public class PaiementController {

    @Autowired
    private PaiementService paiementService;

    @GetMapping
    public ResponseEntity<List<PaiementDTO>> findAll() {
        return ResponseEntity.ok(paiementService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaiementDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(paiementService.findById(id));
    }

    @PostMapping
    public ResponseEntity<PaiementDTO> create(@RequestBody PaiementDTO dto) {
        PaiementDTO created = paiementService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PaiementDTO> update(@PathVariable Long id, @RequestBody PaiementDTO dto) {
        return ResponseEntity.ok(paiementService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        paiementService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/revenus/total")
    public ResponseEntity<Double> getTotalRevenues() {
        return ResponseEntity.ok(paiementService.getTotalRevenues());
    }

    // Réservé à l'étudiant (voir SecurityConfig).
    @GetMapping("/mes-paiements")
    public ResponseEntity<List<PaiementDTO>> mesPaiements(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok(paiementService.findByUtilisateur(userDetails.getUsername(), utilisateurId));
    }

    // Réservé à l'étudiant (voir SecurityConfig) : soumission de la preuve pour SON paiement.
    @PostMapping("/{id}/soumettre")
    public ResponseEntity<PaiementDTO> soumettre(
            @PathVariable Long id,
            @RequestParam(required = false) String reference,
            @RequestParam(required = false) String commentaire,
            @RequestParam(required = false) MultipartFile fichier,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        PaiementDTO updated = paiementService.soumettrePreuve(
                id, userDetails.getUsername(), utilisateurId, reference, commentaire, fichier);
        return ResponseEntity.ok(updated);
    }
}

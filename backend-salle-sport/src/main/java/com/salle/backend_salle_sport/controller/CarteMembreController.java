package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.CarteMembreDTO;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.service.CarteMembreService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/carte-membre")
public class CarteMembreController {

    @Autowired
    private CarteMembreService service;

    /** Carte du membre connecté (étudiant ou autre) */
    @GetMapping("/moi")
    public ResponseEntity<CarteMembreDTO> getMaCarte(
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long uid = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok(service.getCarteMoi(userDetails.getUsername(), uid));
    }

    /** Carte d'un étudiant par ID (usage admin) */
    @GetMapping("/etudiant/{id}")
    public ResponseEntity<CarteMembreDTO> getCarteEtudiant(@PathVariable Long id) {
        return ResponseEntity.ok(service.getCarteEtudiant(id));
    }

    /** Carte d'un autre membre (table membres) par ID (usage admin) */
    @GetMapping("/membre/{id}")
    public ResponseEntity<CarteMembreDTO> getCarteMembre(@PathVariable Long id) {
        return ResponseEntity.ok(service.getCarteMembre(id));
    }

    /** Scan QR : retourne la carte correspondant au code (ex: MEMBRE-DASC-000001) */
    @GetMapping("/scan/{code}")
    public ResponseEntity<?> scanCarte(@PathVariable String code) {
        try {
            return ResponseEntity.ok(service.getCarteByCode(code));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}

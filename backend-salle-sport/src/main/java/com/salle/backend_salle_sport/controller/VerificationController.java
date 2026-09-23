package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.VerificationResultDTO;
import com.salle.backend_salle_sport.entity.VerificationAcces;
import com.salle.backend_salle_sport.service.VerificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/verification")
public class VerificationController {

    @Autowired
    private VerificationService verificationService;

    /**
     * POST /api/verification/scan
     * Body: { "token": "<UUID ou MEMBRE-DASC-000002>" }
     * Vérifie le droit d'accès et enregistre dans l'historique.
     */
    @PostMapping("/scan")
    public ResponseEntity<VerificationResultDTO> scan(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {

        String token = body.get("token");
        if (token == null || token.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        String agentEmail = userDetails != null ? userDetails.getUsername() : "inconnu";
        return ResponseEntity.ok(verificationService.verifier(token, agentEmail));
    }

    /**
     * GET /api/verification/historique
     * Retourne les 100 dernières vérifications, anti-chronologique.
     */
    @GetMapping("/historique")
    public ResponseEntity<List<VerificationAcces>> historique() {
        return ResponseEntity.ok(verificationService.getHistorique());
    }
}

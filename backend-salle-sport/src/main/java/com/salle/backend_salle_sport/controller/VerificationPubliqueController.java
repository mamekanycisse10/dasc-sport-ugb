package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.CarteMembreDTO;
import com.salle.backend_salle_sport.dto.VerificationPubliqueResultDTO;
import com.salle.backend_salle_sport.service.CarteMembreService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Endpoint public (sans authentification) permettant à n'importe quel appareil
 * — téléphone, tablette, ordinateur — de vérifier une carte membre via son QR Code.
 *
 * GET /api/public/verification?token={token}
 *
 * Le token peut être :
 *   - un UUID seul (ancien format QR)           : 3fb0bfbc-132e-4204-...
 *   - une URL complète (nouveau format QR)       : http://IP:4200/verification-carte?token=UUID
 *
 * Cet endpoint est en LECTURE SEULE. Il ne modifie aucune donnée.
 * Il n'enregistre PAS l'historique (réservé à l'endpoint admin /api/verification/scan).
 */
@RestController
@RequestMapping("/api/public")
public class VerificationPubliqueController {

    @Autowired
    private CarteMembreService carteMembreService;

    @GetMapping("/verification")
    public ResponseEntity<VerificationPubliqueResultDTO> verifier(@RequestParam String token) {

        String uuid = extraireUuid(token);
        String maintenant = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"));

        try {
            CarteMembreDTO carte = carteMembreService.getCarteByCode(uuid);

            boolean valide = "ACTIF".equals(carte.getStatut());
            String motif = null;
            if ("SUSPENDU".equals(carte.getStatut())) {
                motif = "Membre suspendu";
            } else if (!"ACTIF".equals(carte.getStatut())) {
                motif = "Membre inactif — carte expirée";
            }

            return ResponseEntity.ok(
                VerificationPubliqueResultDTO.builder()
                    .valide(valide)
                    .motifInvalidite(motif)
                    .nom(carte.getNom())
                    .prenom(carte.getPrenom())
                    .numeroMembre(carte.getNumeroMembre())
                    .typePratiquant(carte.getTypePratiquant())
                    .type(carte.getType())
                    .statut(carte.getStatut())
                    .validiteCarte(carte.getValidite())
                    .photo(carte.getPhoto())
                    .sexe(carte.getSexe())
                    .faculte(carte.getFaculte())
                    .niveau(carte.getNiveau())
                    .dateVerification(maintenant)
                    .build()
            );

        } catch (Exception e) {
            return ResponseEntity.ok(
                VerificationPubliqueResultDTO.builder()
                    .valide(false)
                    .motifInvalidite("QR Code non reconnu par le système DASC")
                    .dateVerification(maintenant)
                    .build()
            );
        }
    }

    /**
     * Extrait l'UUID du token :
     * - si c'est une URL (/verification-carte?token=UUID), retourne l'UUID
     * - sinon retourne le token tel quel (UUID direct, ancien format)
     */
    private String extraireUuid(String input) {
        if (input == null || input.isBlank()) return input;
        String trimmed = input.trim();
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            try {
                URI uri = new URI(trimmed);
                String query = uri.getQuery();
                if (query != null) {
                    for (String param : query.split("&")) {
                        if (param.startsWith("token=")) {
                            return param.substring("token=".length());
                        }
                    }
                }
            } catch (Exception ignored) { }
        }
        return trimmed;
    }
}

package com.salle.backend_salle_sport.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * STUB — NON FONCTIONNEL. Point d'extension pour une future confirmation automatique
 * réelle des paiements via l'API Wave Business officielle (webhook serveur-à-serveur),
 * qui nécessite des identifiants Wave que ce projet n'a pas actuellement.
 *
 * Le flux de confirmation actif aujourd'hui passe par PaiementController#soumettre
 * (auto-validation à la soumission de la référence par l'étudiant). Ce endpoint ne lit
 * ni ne modifie aucune donnée : il est volontairement laissé derrière l'authentification
 * JWT standard (non ajouté au permitAll de SecurityConfig), car un vrai webhook Wave
 * nécessitera un mécanisme de vérification de signature dédié, pas un JWT applicatif.
 */
@RestController
@RequestMapping("/api/webhooks/wave")
public class WaveWebhookController {

    @PostMapping("/confirmation")
    public ResponseEntity<?> confirmation(@RequestBody(required = false) Map<String, Object> payload) {
        return ResponseEntity.status(501).body(Map.of(
                "error", "Non implémenté",
                "detail", "Ce webhook Wave est un point d'extension inerte, non relié à l'API Wave Business."
        ));
    }
}

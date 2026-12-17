package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.ConfirmerPaiementScanDTO;
import com.salle.backend_salle_sport.dto.EnregistrerPaiementDTO;
import com.salle.backend_salle_sport.dto.MensualiteStatsDTO;
import com.salle.backend_salle_sport.dto.MensualiteSuiviDTO;
import com.salle.backend_salle_sport.dto.PaiementDTO;
import com.salle.backend_salle_sport.dto.MesMensualitesDTO;
import com.salle.backend_salle_sport.dto.PaiementScanInfoDTO;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.service.MensualiteService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/mensualites")
public class MensualiteController {

    @Autowired
    private MensualiteService service;

    /** Grille de suivi : tous les membres actifs × 12 mois pour l'année donnée */
    @GetMapping("/suivi")
    public ResponseEntity<List<MensualiteSuiviDTO>> getSuivi(
            @RequestParam(defaultValue = "0") int annee) {
        if (annee <= 0) annee = LocalDate.now().getYear();
        return ResponseEntity.ok(service.getSuivi(annee));
    }

    /** Génère les lignes EN_ATTENTE pour tous les membres actifs pour le mois donné */
    @PostMapping("/generer")
    public ResponseEntity<Map<String, Object>> generer(
            @RequestParam String mois,
            @RequestParam(defaultValue = "0") Double montant) {
        int created = service.genererPourMois(mois, montant);
        return ResponseEntity.ok(Map.of(
                "message", created + " mensualité(s) générée(s) pour " + mois,
                "created", created
        ));
    }

    /** Enregistre le paiement d'une mensualité existante (par son paiementId) */
    @PatchMapping("/{id}/payer")
    public ResponseEntity<PaiementDTO> enregistrerPaiement(
            @PathVariable Long id,
            @RequestBody EnregistrerPaiementDTO dto) {
        return ResponseEntity.ok(service.enregistrerPaiement(id, dto));
    }

    /**
     * Crée + marque comme payée en une opération (upsert).
     * Utilisé quand l'admin saisit un paiement sans génération préalable.
     */
    @PostMapping("/payer")
    public ResponseEntity<PaiementDTO> payerNouvel(@RequestBody EnregistrerPaiementDTO dto) {
        return ResponseEntity.ok(service.payerNouvel(dto));
    }

    /** Statistiques pour un mois donné (ex: "2026-08") */
    @GetMapping("/stats")
    public ResponseEntity<MensualiteStatsDTO> getStats(
            @RequestParam(required = false) String mois) {
        if (mois == null || mois.isBlank()) {
            LocalDate now = LocalDate.now();
            mois = String.format("%d-%02d", now.getYear(), now.getMonthValue());
        }
        return ResponseEntity.ok(service.getStats(mois));
    }

    /** Historique des mensualités d'un étudiant */
    @GetMapping("/historique/{etudiantId}")
    public ResponseEntity<List<PaiementDTO>> getHistorique(@PathVariable Long etudiantId) {
        return ResponseEntity.ok(service.getHistoriqueEtudiant(etudiantId));
    }

    /**
     * (ADMIN) Génère un QR code PNG encodant l'URL de paiement du mois donné.
     * L'admin l'affiche ou l'imprime ; l'étudiant le scanne avec son téléphone.
     */
    @GetMapping("/qr-mois")
    public ResponseEntity<Map<String, String>> getQrMois(
            @RequestParam(required = false) String mois) {
        if (mois == null || mois.isBlank()) {
            LocalDate now = LocalDate.now();
            mois = String.format("%d-%02d", now.getYear(), now.getMonthValue());
        }
        String image = service.genererQrCodeMois(mois);
        return ResponseEntity.ok(Map.of("mois", mois, "image", image));
    }

    /**
     * (ETUDIANT) Retourne les informations de mensualité pour le mois donné,
     * y compris le QR Wave marchand et la config Wave, pour affichage sur la page de paiement.
     */
    @GetMapping("/paiement-scan")
    public ResponseEntity<PaiementScanInfoDTO> getPaiementScan(
            @RequestParam String mois,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok(service.getPaiementScanInfo(userDetails.getUsername(), utilisateurId, mois));
    }

    /**
     * (ETUDIANT) Retourne toutes les mensualités de l'étudiant connecté pour l'année,
     * avec QR Wave et statut calculé (PAYE / EN_ATTENTE / FUTUR).
     */
    @GetMapping("/mes-mensualites")
    public ResponseEntity<MesMensualitesDTO> getMesMensualites(
            @RequestParam(defaultValue = "0") int annee,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        if (annee == 0) annee = java.time.LocalDate.now().getYear();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok(service.getMesMensualites(userDetails.getUsername(), utilisateurId, annee));
    }

    /**
     * (ETUDIANT) Enregistre le paiement d'une mensualité après confirmation Wave.
     * Identifie l'étudiant via le JWT. Protégé contre les doubles paiements.
     */
    @PostMapping("/payer-par-scan")
    public ResponseEntity<PaiementDTO> payerParScan(
            @Valid @RequestBody ConfirmerPaiementScanDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok(service.payerParScan(userDetails.getUsername(), utilisateurId, dto));
    }
}

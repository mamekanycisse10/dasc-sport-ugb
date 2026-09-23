package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Role;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import com.salle.backend_salle_sport.repository.ReservationRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/utilisateurs")
public class UtilisateurController {

    private static final int MINUTES_EN_LIGNE = 5;

    @Autowired private UtilisateurRepository utilisateurRepository;
    @Autowired private EtudiantRepository    etudiantRepository;
    @Autowired private ReservationRepository  reservationRepository;
    @Autowired private PaiementRepository     paiementRepository;

    // ── Helpers ──────────────────────────────────────────────────────────────

    private boolean isEnLigne(Utilisateur u) {
        return u.getDerniereActivite() != null
                && u.getDerniereActivite().isAfter(LocalDateTime.now().minusMinutes(MINUTES_EN_LIGNE));
    }

    private Map<String, Object> toEnrichi(Utilisateur u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id",               u.getId());
        map.put("email",            u.getEmail());
        map.put("role",             u.getRole() != null ? u.getRole().name() : null);
        map.put("actif",            u.getActif());
        map.put("createdAt",        u.getCreatedAt());
        map.put("loginCount",       u.getLoginCount());
        map.put("derniereConnexion", u.getDerniereConnexion());
        map.put("derniereActivite", u.getDerniereActivite());
        map.put("enLigne",          isEnLigne(u));
        map.put("typePratiquant",   u.getTypePratiquant() != null ? u.getTypePratiquant() : "ETUDIANT");

        etudiantRepository.findByUtilisateurId(u.getId()).ifPresent(e -> {
            map.put("nom",            e.getNom());
            map.put("prenom",         e.getPrenom());
            map.put("matricule",      e.getMatricule());
            map.put("telephone",      e.getTelephone());
            map.put("photo",          e.getPhoto());
            map.put("etudiantId",     e.getId());
            map.put("dateInscription", e.getDateInscription());
            map.put("statutCompte",   e.getStatut());
        });

        return map;
    }

    // ── Endpoints ─────────────────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> findAll() {
        List<Map<String, Object>> result = utilisateurRepository.findAll()
                .stream().map(this::toEnrichi).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> findById(@PathVariable Long id) {
        return utilisateurRepository.findById(id)
                .map(u -> ResponseEntity.ok(toEnrichi(u)))
                .orElse(ResponseEntity.notFound().build());
    }

    /** Profil détaillé avec stats (réservations, paiements). */
    @GetMapping("/{id}/profil")
    public ResponseEntity<Map<String, Object>> getProfil(@PathVariable Long id) {
        return utilisateurRepository.findById(id).map(u -> {
            Map<String, Object> map = toEnrichi(u);

            if (map.containsKey("etudiantId")) {
                Long etudiantId = ((Number) map.get("etudiantId")).longValue();
                map.put("nbReservations",
                        reservationRepository.findByEtudiantId(etudiantId).size());
                long nbPaies = paiementRepository
                        .findByEtudiantIdOrderByCreatedAtDesc(etudiantId).stream()
                        .filter(p -> "PAYE".equals(p.getStatut())).count();
                map.put("nbPaiements", nbPaies);
            }

            return ResponseEntity.ok(map);
        }).orElse(ResponseEntity.notFound().build());
    }

    /** Heartbeat — tout utilisateur authentifié met à jour sa dernière activité. */
    @PostMapping("/heartbeat")
    public ResponseEntity<Void> heartbeat(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.ok().build();
        utilisateurRepository.findByEmail(userDetails.getUsername()).ifPresent(u -> {
            u.setDerniereActivite(LocalDateTime.now());
            utilisateurRepository.save(u);
        });
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{id}/actif")
    public ResponseEntity<Map<String, Object>> toggleActif(@PathVariable Long id) {
        return utilisateurRepository.findById(id).map(u -> {
            u.setActif(!Boolean.TRUE.equals(u.getActif()));
            utilisateurRepository.save(u);
            return ResponseEntity.ok(toEnrichi(u));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<Map<String, Object>> changeRole(
            @PathVariable Long id, @RequestParam String role) {
        return utilisateurRepository.findById(id).map(u -> {
            u.setRole(Role.valueOf(role));
            utilisateurRepository.save(u);
            return ResponseEntity.ok(toEnrichi(u));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        utilisateurRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}

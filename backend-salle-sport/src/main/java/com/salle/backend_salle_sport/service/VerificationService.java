package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.CarteMembreDTO;
import com.salle.backend_salle_sport.dto.VerificationResultDTO;
import com.salle.backend_salle_sport.entity.Paiement;
import com.salle.backend_salle_sport.entity.VerificationAcces;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import com.salle.backend_salle_sport.repository.VerificationAccesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class VerificationService {

    @Autowired private CarteMembreService carteMembreService;
    @Autowired private PaiementRepository paiementRepository;
    @Autowired private VerificationAccesRepository verificationAccesRepository;

    /**
     * Vérifie le droit d'accès à partir d'un token QR (UUID) ou d'un numéro
     * de membre (MEMBRE-DASC-000002 / AUTRE-DASC-000001).
     * Enregistre systématiquement le résultat dans l'historique.
     */
    @Transactional
    public VerificationResultDTO verifier(String input, String agentEmail) {
        // 1. Identifier le membre
        CarteMembreDTO carte;
        try {
            carte = resolveInput(input);
        } catch (Exception e) {
            return VerificationResultDTO.builder()
                .accesAutorise(false)
                .motifRefus("QR Code ou numéro de membre inconnu")
                .carte(null)
                .verificationId(null)
                .build();
        }

        // 2. Contrôle d'accès
        boolean autorise = true;
        String motif = null;
        String statut = carte.getStatut() != null ? carte.getStatut() : "INACTIF";

        if ("SUSPENDU".equals(statut)) {
            autorise = false;
            motif = "Membre suspendu";
        } else if (!"ACTIF".equals(statut)) {
            autorise = false;
            motif = "Membre inactif — carte expirée";
        } else if ("ETUDIANT".equals(carte.getType()) && carte.getId() != null) {
            // Pour les étudiants : vérifier la mensualité du mois courant si elle existe
            String moisActuel = YearMonth.now().toString(); // ex: "2026-08"
            Optional<Paiement> mensualite = paiementRepository
                .findByEtudiantIdAndTypePaiementAndMoisConcerne(carte.getId(), "MENSUALITE", moisActuel);

            if (mensualite.isPresent() && !"PAYE".equals(mensualite.get().getStatut())) {
                autorise = false;
                motif = "Mensualité de " + formatMois(moisActuel) + " impayée";
            }
            // Pas de mensualité générée pour ce mois → bénéfice du doute, accès accordé
        }

        // 3. Enregistrement dans l'historique
        VerificationAcces hist = new VerificationAcces();
        hist.setMembreId(carte.getId());
        hist.setMembreType(carte.getType());
        hist.setMembreNom(carte.getNom() != null ? carte.getNom() : "");
        hist.setMembrePrenom(carte.getPrenom() != null ? carte.getPrenom() : "");
        hist.setAccesAutorise(autorise);
        hist.setMotifRefus(motif);
        hist.setAgentEmail(agentEmail);
        VerificationAcces saved = verificationAccesRepository.save(hist);

        return VerificationResultDTO.builder()
            .accesAutorise(autorise)
            .motifRefus(motif)
            .carte(carte)
            .verificationId(saved.getId())
            .build();
    }

    public List<VerificationAcces> getHistorique() {
        return verificationAccesRepository.findTop100ByOrderByDateControleDesc();
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Résout l'input en CarteMembreDTO. Formats acceptés :
     * - URL complète : http://IP:4200/verification-carte?token=UUID  (nouveau format QR)
     * - UUID seul    : 3fb0bfbc-132e-4204-8e87-1e8203cef416          (ancien format QR)
     * - MEMBRE-DASC-000002 → étudiant ID 2
     * - AUTRE-DASC-000001  → autre membre ID 1
     */
    private CarteMembreDTO resolveInput(String input) {
        if (input == null || input.isBlank()) throw new RuntimeException("Input vide");
        String trimmed = input.trim();

        // Nouveau format QR : URL contenant ?token=UUID
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            trimmed = extraireTokenDurlQr(trimmed);
        }

        if (trimmed.toUpperCase().startsWith("MEMBRE-DASC-")) {
            Long id = Long.parseLong(trimmed.substring("MEMBRE-DASC-".length()));
            return carteMembreService.getCarteEtudiant(id);
        }
        if (trimmed.toUpperCase().startsWith("AUTRE-DASC-")) {
            Long id = Long.parseLong(trimmed.substring("AUTRE-DASC-".length()));
            return carteMembreService.getCarteMembre(id);
        }
        // UUID (ancien QR) ou token extrait de l'URL
        return carteMembreService.getCarteByCode(trimmed);
    }

    /** Extrait le paramètre ?token= d'une URL de vérification. Retourne l'URL telle quelle si extraction impossible. */
    private String extraireTokenDurlQr(String url) {
        try {
            URI uri = new URI(url);
            String query = uri.getQuery();
            if (query != null) {
                for (String param : query.split("&")) {
                    if (param.startsWith("token=")) {
                        return param.substring("token=".length());
                    }
                }
            }
        } catch (Exception ignored) { }
        return url;
    }

    private String formatMois(String moisConcerne) {
        try {
            YearMonth ym = YearMonth.parse(moisConcerne);
            return ym.getMonth().getDisplayName(TextStyle.FULL, Locale.FRENCH) + " " + ym.getYear();
        } catch (Exception e) {
            return moisConcerne;
        }
    }
}

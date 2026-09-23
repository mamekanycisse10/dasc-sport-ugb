package com.salle.backend_salle_sport.scheduler;

import com.salle.backend_salle_sport.service.MensualiteService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class MensualiteScheduler {

    private static final Logger log = LoggerFactory.getLogger(MensualiteScheduler.class);

    private static final double MONTANT_DEFAUT = 5000.0;

    @Autowired
    private MensualiteService mensualiteService;

    /**
     * Génère chaque nuit les lignes de mensualité EN_ATTENTE pour tous les membres actifs
     * du mois courant. Idempotent : les membres déjà générés sont ignorés.
     */
    @Scheduled(cron = "0 0 0 * * *")
    public void genererMensualitesMoisCourant() {
        LocalDate now = LocalDate.now();
        String moisConcerne = String.format("%d-%02d", now.getYear(), now.getMonthValue());
        try {
            int created = mensualiteService.genererPourMois(moisConcerne, MONTANT_DEFAUT);
            if (created > 0) {
                log.info("Mensualités auto-générées : {} nouvelle(s) pour {}", created, moisConcerne);
            }
        } catch (Exception e) {
            log.error("Erreur lors de la génération automatique des mensualités pour {} : {}", moisConcerne, e.getMessage());
        }
    }
}

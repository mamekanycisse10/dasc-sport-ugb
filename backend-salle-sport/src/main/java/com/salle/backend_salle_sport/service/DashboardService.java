package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.DashboardStats;
import com.salle.backend_salle_sport.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private ActiviteRepository activiteRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private PaiementRepository paiementRepository;

    @Autowired
    private CoachRepository coachRepository;

    public DashboardStats getStats() {
        long totalEtudiants = etudiantRepository.count();
        long etudiantsActifs = etudiantRepository.countByStatut("ACTIF");
        long totalActivites = activiteRepository.count();
        long totalReservations = reservationRepository.count();
        long reservationsEnAttente = reservationRepository.countByStatut("EN_ATTENTE");
        long totalMessages = messageRepository.count();
        long messagesNonLus = messageRepository.countByLu(false);
        long totalAnnonces = annonceRepository.count();
        Double revenusTotal = paiementRepository.sumMontantByStatut("PAYE");
        long totalCoachs = coachRepository.count();

        return new DashboardStats(
                totalEtudiants,
                etudiantsActifs,
                totalActivites,
                totalReservations,
                reservationsEnAttente,
                totalMessages,
                messagesNonLus,
                totalAnnonces,
                revenusTotal != null ? revenusTotal : 0.0,
                totalCoachs
        );
    }
}

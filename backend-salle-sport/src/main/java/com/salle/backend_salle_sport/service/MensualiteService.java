package com.salle.backend_salle_sport.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.salle.backend_salle_sport.dto.ConfirmerPaiementScanDTO;
import com.salle.backend_salle_sport.dto.EnregistrerPaiementDTO;
import com.salle.backend_salle_sport.dto.MensualiteStatsDTO;
import com.salle.backend_salle_sport.dto.MensualiteSuiviDTO;
import com.salle.backend_salle_sport.dto.MoisStatutDTO;
import com.salle.backend_salle_sport.dto.PaiementDTO;
import com.salle.backend_salle_sport.dto.MesMensualitesDTO;
import com.salle.backend_salle_sport.dto.PaiementScanInfoDTO;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.QrCodeWave;
import com.salle.backend_salle_sport.entity.Paiement;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.exception.BadRequestException;
import com.salle.backend_salle_sport.exception.ConflictException;
import com.salle.backend_salle_sport.exception.ResourceNotFoundException;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import com.salle.backend_salle_sport.repository.QrCodeWaveRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import com.salle.backend_salle_sport.repository.WaveConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MensualiteService {

    @Autowired
    private PaiementRepository paiementRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private QrCodeWaveRepository qrCodeWaveRepository;

    @Autowired
    private WaveConfigRepository waveConfigRepository;

    @Autowired
    private HistoriqueService historiqueService;

    @Value("${app.frontend.url:http://localhost:4200}")
    private String frontendUrl;

    // ─── SUIVI ANNUEL ────────────────────────────────────────────────────────

    /**
     * Retourne la grille de suivi des mensualités pour tous les étudiants actifs
     * sur l'année donnée (12 colonnes Jan-Déc).
     */
    public List<MensualiteSuiviDTO> getSuivi(int annee) {
        List<Etudiant> etudiants = etudiantRepository.findByStatut("ACTIF");

        // Charger toutes les mensualités de l'année en une seule requête
        String prefixe = annee + "-%";
        List<Paiement> toutesLesRangees = paiementRepository
                .findByTypePaiementAndAnnee("MENSUALITE", prefixe);

        // Index : etudiantId → (moisConcerne → Paiement)
        Map<Long, Map<String, Paiement>> index = toutesLesRangees.stream()
                .filter(p -> p.getEtudiant() != null)
                .collect(Collectors.groupingBy(
                        p -> p.getEtudiant().getId(),
                        Collectors.toMap(Paiement::getMoisConcerne, p -> p)
                ));

        LocalDateTime now = LocalDateTime.now();
        List<MensualiteSuiviDTO> result = new ArrayList<>();

        for (Etudiant etudiant : etudiants) {
            MensualiteSuiviDTO suivi = new MensualiteSuiviDTO();
            suivi.setEtudiantId(etudiant.getId());
            suivi.setEtudiantNom(etudiant.getNom());
            suivi.setEtudiantPrenom(etudiant.getPrenom());
            suivi.setEtudiantEmail(etudiant.getEmail());
            suivi.setEtudiantPhoto(etudiant.getPhoto());

            Map<String, Paiement> parMois = index.getOrDefault(etudiant.getId(), Map.of());
            List<MoisStatutDTO> moisStatuts = new ArrayList<>();

            for (int mois = 1; mois <= 12; mois++) {
                String cle = String.format("%d-%02d", annee, mois);
                MoisStatutDTO ms = new MoisStatutDTO();
                ms.setMois(mois);
                ms.setAnnee(annee);
                ms.setMoisConcerne(cle);

                // Date limite = dernier jour du mois à 23:59:59
                YearMonth ym = YearMonth.of(annee, mois);
                LocalDateTime dateLimite = ym.atEndOfMonth().atTime(23, 59, 59);
                ms.setDateLimite(dateLimite);
                ms.setDateDepassee(dateLimite.isBefore(now));

                if (parMois.containsKey(cle)) {
                    Paiement p = parMois.get(cle);
                    ms.setPaiementId(p.getId());
                    ms.setMontant(p.getMontant());
                    ms.setDatePaiement(p.getDatePaiement());
                    ms.setModePaiement(p.getModePaiement());
                    ms.setReference(p.getReference());

                    if ("PAYE".equals(p.getStatut())) {
                        ms.setStatut("PAYE");
                    } else {
                        // EN_ATTENTE ou autre : rouge si échéance passée, gris sinon
                        ms.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
                    }
                } else {
                    // Pas de ligne : rouge si le mois est passé, gris sinon
                    ms.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
                }

                moisStatuts.add(ms);
            }

            suivi.setMoisStatuts(moisStatuts);
            result.add(suivi);
        }

        return result;
    }

    // ─── GÉNÉRATION AUTOMATIQUE ───────────────────────────────────────────────

    /**
     * Génère les lignes de mensualité pour tous les étudiants actifs pour le mois donné.
     * Idempotent : si la ligne existe déjà pour un étudiant, elle est ignorée.
     */
    @Transactional
    public int genererPourMois(String moisConcerne, Double montantDefaut) {
        // Valider le format "YYYY-MM"
        String[] parts = moisConcerne.split("-");
        if (parts.length != 2) throw new BadRequestException("Format mois invalide : attendu YYYY-MM");
        int annee = Integer.parseInt(parts[0]);
        int mois  = Integer.parseInt(parts[1]);

        YearMonth ym = YearMonth.of(annee, mois);
        LocalDateTime dateLimite = ym.atEndOfMonth().atTime(23, 59, 59);

        List<Etudiant> etudiants = etudiantRepository.findByStatut("ACTIF");
        int created = 0;

        for (Etudiant etudiant : etudiants) {
            if (paiementRepository.existsByEtudiantIdAndTypePaiementAndMoisConcerne(
                    etudiant.getId(), "MENSUALITE", moisConcerne)) {
                continue; // déjà générée
            }
            Paiement p = new Paiement();
            p.setTypePaiement("MENSUALITE");
            p.setMoisConcerne(moisConcerne);
            p.setEtudiant(etudiant);
            p.setMontant(montantDefaut != null ? montantDefaut : 0.0);
            p.setStatut("EN_ATTENTE");
            p.setDateLimite(dateLimite);
            paiementRepository.save(p);
            created++;
        }
        return created;
    }

    // ─── ENREGISTREMENT D'UN PAIEMENT ─────────────────────────────────────────

    /**
     * Marque une mensualité existante comme payée.
     */
    @Transactional
    public PaiementDTO enregistrerPaiement(Long paiementId, EnregistrerPaiementDTO dto) {
        Paiement p = paiementRepository.findById(paiementId)
                .orElseThrow(() -> new ResourceNotFoundException("Mensualité introuvable : " + paiementId));

        if (dto.getMontant() != null) p.setMontant(dto.getMontant());
        if (dto.getModePaiement() != null) p.setModePaiement(dto.getModePaiement());
        if (dto.getReference() != null && !dto.getReference().isBlank()) p.setReference(dto.getReference());
        if (dto.getCommentaire() != null && !dto.getCommentaire().isBlank()) p.setCommentaire(dto.getCommentaire());
        p.setStatut("PAYE");
        p.setDatePaiement(LocalDateTime.now());

        Paiement saved = paiementRepository.save(p);
        return toDTO(saved);
    }

    /**
     * Crée et marque comme payée une mensualité en une seule opération.
     * Utilisé quand l'admin saisit un paiement pour un mois sans ligne préalable,
     * ou met à jour une ligne existante (upsert).
     */
    @Transactional
    public PaiementDTO payerNouvel(EnregistrerPaiementDTO dto) {
        if (dto.getEtudiantId() == null || dto.getMoisConcerne() == null) {
            throw new BadRequestException("etudiantId et moisConcerne sont obligatoires.");
        }

        // Upsert : récupère la ligne existante ou en crée une nouvelle
        Optional<Paiement> existing = paiementRepository
                .findByEtudiantIdAndTypePaiementAndMoisConcerne(
                        dto.getEtudiantId(), "MENSUALITE", dto.getMoisConcerne());

        Paiement p = existing.orElseGet(() -> {
            Etudiant etudiant = etudiantRepository.findById(dto.getEtudiantId())
                    .orElseThrow(() -> new ResourceNotFoundException("Étudiant introuvable : " + dto.getEtudiantId()));
            String[] parts = dto.getMoisConcerne().split("-");
            YearMonth ym = YearMonth.of(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]));
            Paiement nouveau = new Paiement();
            nouveau.setTypePaiement("MENSUALITE");
            nouveau.setMoisConcerne(dto.getMoisConcerne());
            nouveau.setEtudiant(etudiant);
            nouveau.setDateLimite(ym.atEndOfMonth().atTime(23, 59, 59));
            return nouveau;
        });

        if (dto.getMontant() != null) p.setMontant(dto.getMontant());
        if (dto.getModePaiement() != null) p.setModePaiement(dto.getModePaiement());
        if (dto.getReference() != null && !dto.getReference().isBlank()) p.setReference(dto.getReference());
        if (dto.getCommentaire() != null && !dto.getCommentaire().isBlank()) p.setCommentaire(dto.getCommentaire());
        p.setStatut("PAYE");
        p.setDatePaiement(LocalDateTime.now());

        Paiement saved = paiementRepository.save(p);
        return toDTO(saved);
    }

    // ─── STATISTIQUES ─────────────────────────────────────────────────────────

    public MensualiteStatsDTO getStats(String moisConcerne) {
        LocalDateTime now = LocalDateTime.now();
        MensualiteStatsDTO stats = new MensualiteStatsDTO();
        stats.setMoisConcerne(moisConcerne);

        int totalActifs = etudiantRepository.findByStatut("ACTIF").size();
        stats.setTotalMembres(totalActifs);

        long payes   = paiementRepository.countPayesByMois(moisConcerne);
        long impayes = paiementRepository.countImpayesByMois(moisConcerne);
        Double encaisse  = paiementRepository.sumMontantPayesByMois(moisConcerne);
        Double restant   = paiementRepository.sumMontantImpayesByMois(moisConcerne);

        // Calculer le nombre de mois futurs (pas encore dus)
        String[] parts = moisConcerne.split("-");
        YearMonth ym = YearMonth.of(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]));
        LocalDateTime dateLimite = ym.atEndOfMonth().atTime(23, 59, 59);
        boolean futur = dateLimite.isAfter(now);
        long futurCount = futur ? Math.max(0, totalActifs - payes - impayes) : 0;

        stats.setPayesCount(payes);
        stats.setImpayesCount(impayes);
        stats.setFuturCount(futurCount);
        stats.setMontantEncaisse(encaisse != null ? encaisse : 0.0);
        stats.setMontantRestant(restant != null ? restant : 0.0);
        stats.setTauxPaiement(totalActifs > 0 ? (double) payes / totalActifs * 100 : 0.0);

        return stats;
    }

    // ─── HISTORIQUE ────────────────────────────────────────────────────────────

    public List<PaiementDTO> getHistoriqueEtudiant(Long etudiantId) {
        return paiementRepository
                .findByEtudiantIdAndTypePaiementOrderByMoisConcerneDesc(etudiantId, "MENSUALITE")
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // ─── QR CODE DU MOIS ─────────────────────────────────────────────────────

    /**
     * Génère un QR code (image PNG base64) qui encode l'URL de la page de paiement
     * du frontend pour le mois donné. L'étudiant scanne ce QR avec son téléphone
     * pour arriver directement sur la page de confirmation de sa mensualité.
     */
    public String genererQrCodeMois(String moisConcerne) {
        String url = frontendUrl + "/espace-etudiant/payer-mensualite?mois=" + moisConcerne;
        try {
            QRCodeWriter writer = new QRCodeWriter();
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.MARGIN, 2);
            BitMatrix matrix = writer.encode(url, BarcodeFormat.QR_CODE, 300, 300, hints);
            BufferedImage image = MatrixToImageWriter.toBufferedImage(matrix);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(image, "PNG", baos);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (Exception e) {
            throw new RuntimeException("Erreur lors de la génération du QR code : " + e.getMessage(), e);
        }
    }

    // ─── PAIEMENT VIA SCAN (ÉTUDIANT) ────────────────────────────────────────

    /**
     * Retourne les informations de mensualité d'un étudiant pour un mois donné,
     * incluant l'image QR Wave marchand et la config Wave pour l'affichage sur la
     * page de paiement après scan.
     */
    @Transactional(readOnly = true)
    public PaiementScanInfoDTO getPaiementScanInfo(String email, Long utilisateurId, String moisConcerne) {
        Etudiant etudiant = resolveEtudiant(utilisateurId, email);
        if (etudiant == null) throw new ResourceNotFoundException("Étudiant introuvable pour l'utilisateur connecté.");

        String[] parts = moisConcerne.split("-");
        int annee = Integer.parseInt(parts[0]);
        int mois  = Integer.parseInt(parts[1]);

        PaiementScanInfoDTO info = new PaiementScanInfoDTO();
        info.setMoisConcerne(moisConcerne);
        info.setMois(mois);
        info.setAnnee(annee);
        info.setEtudiantNom(etudiant.getNom());
        info.setEtudiantPrenom(etudiant.getPrenom());
        info.setEtudiantEmail(etudiant.getEmail());

        Optional<Paiement> pOpt = paiementRepository
                .findByEtudiantIdAndTypePaiementAndMoisConcerne(etudiant.getId(), "MENSUALITE", moisConcerne);

        LocalDateTime dateLimite = YearMonth.of(annee, mois).atEndOfMonth().atTime(23, 59, 59);
        LocalDateTime now = LocalDateTime.now();

        if (pOpt.isPresent()) {
            Paiement p = pOpt.get();
            info.setPaiementId(p.getId());
            info.setMontant(p.getMontant());
            if ("PAYE".equals(p.getStatut())) {
                info.setStatut("PAYE");
            } else {
                info.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
            }
        } else {
            info.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
        }

        // QR Wave marchand correspondant au montant (ou premier disponible)
        if (info.getMontant() != null) {
            qrCodeWaveRepository.findFirstByMontant(info.getMontant())
                    .ifPresent(qr -> info.setQrCodeWaveImage(qr.getImage()));
        }
        if (info.getQrCodeWaveImage() == null) {
            qrCodeWaveRepository.findAll().stream().findFirst()
                    .ifPresent(qr -> info.setQrCodeWaveImage(qr.getImage()));
        }

        // Configuration Wave
        waveConfigRepository.findTopByOrderByIdAsc().ifPresent(wc -> {
            info.setNumeroWave(wc.getNumeroWave());
            info.setBeneficiaire(wc.getBeneficiaire());
        });

        return info;
    }

    /**
     * Enregistre le paiement d'une mensualité soumis par l'étudiant lui-même
     * après avoir scanné le QR Code du mois et saisi sa référence Wave.
     * Protégé contre les doubles paiements.
     */
    @Transactional
    public PaiementDTO payerParScan(String email, Long utilisateurId, ConfirmerPaiementScanDTO dto) {
        if (dto.getReference() == null || dto.getReference().isBlank()) {
            throw new BadRequestException("La référence de transaction Wave est obligatoire.");
        }
        if (dto.getMoisConcerne() == null || dto.getMoisConcerne().isBlank()) {
            throw new BadRequestException("Le mois concerné est obligatoire.");
        }
        // Le montant doit correspondre à un QR Wave configuré : le client ne choisit pas un montant arbitraire.
        if (dto.getMontant() == null) {
            throw new BadRequestException("Le montant du paiement Wave est obligatoire.");
        }
        if (qrCodeWaveRepository.findFirstByMontant(dto.getMontant()).isEmpty()) {
            throw new BadRequestException("Montant Wave non reconnu. Veuillez sélectionner un QR code valide.");
        }

        Etudiant etudiant = resolveEtudiant(utilisateurId, email);
        if (etudiant == null) throw new ResourceNotFoundException("Étudiant introuvable pour l'utilisateur connecté.");

        // Protection double paiement
        Optional<Paiement> existing = paiementRepository
                .findByEtudiantIdAndTypePaiementAndMoisConcerne(etudiant.getId(), "MENSUALITE", dto.getMoisConcerne());

        if (existing.isPresent() && "PAYE".equals(existing.get().getStatut())) {
            throw new ConflictException("La mensualité de " + dto.getMoisConcerne() + " est déjà enregistrée comme payée.");
        }

        Paiement p = existing.orElseGet(() -> {
            String[] parts = dto.getMoisConcerne().split("-");
            YearMonth ym = YearMonth.of(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]));
            Paiement nouveau = new Paiement();
            nouveau.setTypePaiement("MENSUALITE");
            nouveau.setMoisConcerne(dto.getMoisConcerne());
            nouveau.setEtudiant(etudiant);
            nouveau.setDateLimite(ym.atEndOfMonth().atTime(23, 59, 59));
            return nouveau;
        });

        if (dto.getMontant() != null) p.setMontant(dto.getMontant());
        p.setReference(dto.getReference().trim());
        if (dto.getCommentaire() != null && !dto.getCommentaire().isBlank()) p.setCommentaire(dto.getCommentaire());
        p.setModePaiement(dto.getModePaiement() != null && !dto.getModePaiement().isBlank() ? dto.getModePaiement() : "WAVE");
        p.setStatut("PAYE");
        p.setDatePaiement(LocalDateTime.now());

        Paiement saved = paiementRepository.save(p);

        String detail = "Mensualité " + dto.getMoisConcerne() + " de " +
                (saved.getMontant() != null ? saved.getMontant().intValue() + " FCFA" : "—") +
                " confirmée via QR code par " + etudiant.getPrenom() + " " + etudiant.getNom() +
                " (réf: " + dto.getReference().trim() + ")";
        historiqueService.enregistrer(email, "PAIEMENT", "PAIEMENT", saved.getId(), detail);

        return toDTO(saved);
    }

    // ─── TABLEAU DE BORD ÉTUDIANT ─────────────────────────────────────────────

    /**
     * Retourne toutes les mensualités de l'étudiant connecté pour l'année donnée,
     * avec le QR Wave correspondant au montant et la configuration Wave.
     */
    @Transactional(readOnly = true)
    public MesMensualitesDTO getMesMensualites(String email, Long utilisateurId, int annee) {
        Etudiant etudiant = resolveEtudiant(utilisateurId, email);
        if (etudiant == null) {
            throw new ResourceNotFoundException(
                "Aucun profil étudiant trouvé pour ce compte. Veuillez contacter l'administration.");
        }

        MesMensualitesDTO result = new MesMensualitesDTO();
        result.setEtudiantNom(etudiant.getNom());
        result.setEtudiantPrenom(etudiant.getPrenom());
        result.setEtudiantEmail(etudiant.getEmail());
        result.setAnnee(annee);

        // Configuration Wave
        waveConfigRepository.findTopByOrderByIdAsc().ifPresent(wc -> {
            result.setNumeroWave(wc.getNumeroWave());
            result.setBeneficiaire(wc.getBeneficiaire());
        });

        // Tous les QR Wave indexés par montant arrondi
        List<QrCodeWave> qrCodes = qrCodeWaveRepository.findAllByOrderByMontantAsc();
        Map<Long, String> qrParMontant = new java.util.LinkedHashMap<>();
        for (QrCodeWave qr : qrCodes) {
            if (qr.getMontant() != null) {
                qrParMontant.put(Math.round(qr.getMontant()), qr.getImage());
            }
        }
        String defaultQr = qrCodes.isEmpty() ? null : qrCodes.get(0).getImage();

        // Mensualités de l'étudiant pour l'année
        String prefixeAnnee = annee + "-";
        Map<String, Paiement> paiementParMois =
            paiementRepository.findByEtudiantIdAndTypePaiementOrderByMoisConcerneDesc(
                etudiant.getId(), "MENSUALITE")
            .stream()
            .filter(p -> p.getMoisConcerne() != null && p.getMoisConcerne().startsWith(prefixeAnnee))
            .collect(Collectors.toMap(Paiement::getMoisConcerne, p -> p, (a, b) -> a));

        LocalDateTime now = LocalDateTime.now();
        DateTimeFormatter fmt = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        List<PaiementScanInfoDTO> mensualites = new ArrayList<>();

        for (int mois = 1; mois <= 12; mois++) {
            String cle = String.format("%d-%02d", annee, mois);
            YearMonth ym = YearMonth.of(annee, mois);
            LocalDateTime dateLimite = ym.atEndOfMonth().atTime(23, 59, 59);

            PaiementScanInfoDTO item = new PaiementScanInfoDTO();
            item.setMoisConcerne(cle);
            item.setMois(mois);
            item.setAnnee(annee);
            item.setDateLimite(dateLimite.format(fmt));
            item.setNumeroWave(result.getNumeroWave());
            item.setBeneficiaire(result.getBeneficiaire());

            if (paiementParMois.containsKey(cle)) {
                Paiement p = paiementParMois.get(cle);
                item.setPaiementId(p.getId());
                item.setMontant(p.getMontant());
                item.setReference(p.getReference());
                if ("PAYE".equals(p.getStatut())) {
                    item.setStatut("PAYE");
                } else {
                    item.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
                }
            } else {
                // Aucune ligne générée pour ce mois
                item.setStatut(dateLimite.isBefore(now) ? "EN_ATTENTE" : "FUTUR");
            }

            // QR Wave correspondant au montant, ou premier disponible
            if (item.getMontant() != null) {
                String qrImg = qrParMontant.get(Math.round(item.getMontant()));
                item.setQrCodeWaveImage(qrImg != null ? qrImg : defaultQr);
            } else {
                item.setQrCodeWaveImage(defaultQr);
            }

            mensualites.add(item);
        }

        result.setMensualites(mensualites);
        return result;
    }

    // ─── RÉSOLUTION ÉTUDIANT ─────────────────────────────────────────────────

    private Etudiant resolveEtudiant(Long utilisateurId, String email) {
        if (utilisateurId != null) {
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurIdJpql(utilisateurId);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByUtilisateurId(utilisateurId);
            if (found.isPresent()) return found.get();
        }
        if (email != null) {
            Optional<Etudiant> found = etudiantRepository.findByUtilisateurEmailJpql(email);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByUtilisateurEmail(email);
            if (found.isPresent()) return found.get();
            found = etudiantRepository.findByEmail(email);
            if (found.isPresent()) return found.get();
            Optional<Utilisateur> u = utilisateurRepository.findByEmail(email);
            if (u.isPresent() && u.get().getId() != null) {
                found = etudiantRepository.findByUtilisateurIdJpql(u.get().getId());
                if (found.isPresent()) return found.get();
            }
        }
        return null;
    }

    // ─── MAPPING ──────────────────────────────────────────────────────────────

    private PaiementDTO toDTO(Paiement p) {
        PaiementDTO dto = new PaiementDTO();
        dto.setId(p.getId());
        dto.setMontant(p.getMontant());
        dto.setStatut(p.getStatut());
        dto.setModePaiement(p.getModePaiement());
        dto.setDatePaiement(p.getDatePaiement());
        dto.setReference(p.getReference());
        dto.setTypePaiement(p.getTypePaiement());
        dto.setMoisConcerne(p.getMoisConcerne());
        dto.setDateLimite(p.getDateLimite());
        dto.setCommentaire(p.getCommentaire());
        dto.setCreatedAt(p.getCreatedAt());
        if (p.getEtudiant() != null) {
            dto.setEtudiantId(p.getEtudiant().getId());
            dto.setEtudiantNom(p.getEtudiant().getNom());
            dto.setEtudiantPrenom(p.getEtudiant().getPrenom());
        }
        return dto;
    }
}

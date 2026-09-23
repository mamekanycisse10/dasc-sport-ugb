package com.salle.backend_salle_sport.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.salle.backend_salle_sport.dto.CarteMembreDTO;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.InscriptionActivite;
import com.salle.backend_salle_sport.entity.Membre;
import com.salle.backend_salle_sport.entity.Paiement;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.InscriptionActiviteRepository;
import com.salle.backend_salle_sport.repository.MembreRepository;
import com.salle.backend_salle_sport.repository.PaiementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class CarteMembreService {

    @Value("${app.qr.verification.base-url:http://localhost:4200}")
    private String qrBaseUrl;

    @Autowired private EtudiantRepository etudiantRepository;
    @Autowired private MembreRepository membreRepository;
    @Autowired private InscriptionActiviteRepository inscriptionActiviteRepository;
    @Autowired private PaiementRepository paiementRepository;

    // ─── API publique ────────────────────────────────────────────────────────

    @Transactional
    public CarteMembreDTO getCarteEtudiant(Long id) {
        Etudiant e = etudiantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Étudiant introuvable : " + id));
        return buildCarteEtudiant(e);
    }

    @Transactional
    public CarteMembreDTO getCarteMembre(Long id) {
        Membre m = membreRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Membre introuvable : " + id));
        return buildCarteMembre(m);
    }

    @Transactional
    public CarteMembreDTO getCarteMoi(String email, Long utilisateurId) {
        Optional<Etudiant> opt = Optional.empty();
        if (utilisateurId != null) {
            opt = etudiantRepository.findByUtilisateurIdJpql(utilisateurId);
            if (opt.isEmpty()) opt = etudiantRepository.findByUtilisateurId(utilisateurId);
        }
        if (opt.isEmpty() && email != null) {
            opt = etudiantRepository.findByUtilisateurEmailJpql(email);
            if (opt.isEmpty()) opt = etudiantRepository.findByEmail(email);
        }
        if (opt.isPresent()) return buildCarteEtudiant(opt.get());
        throw new RuntimeException("Aucun profil membre trouvé pour ce compte.");
    }

    /**
     * Scan du QR Code : le contenu du QR est le qrCodeToken UUID unique.
     * Recherche d'abord parmi les étudiants, ensuite parmi les autres membres.
     */
    @Transactional
    public CarteMembreDTO getCarteByCode(String token) {
        Optional<Etudiant> et = etudiantRepository.findByQrCodeToken(token);
        if (et.isPresent()) return buildCarteEtudiant(et.get());

        Optional<Membre> m = membreRepository.findByQrCodeToken(token);
        if (m.isPresent()) return buildCarteMembre(m.get());

        throw new RuntimeException("QR Code invalide ou membre introuvable.");
    }

    // ─── Builders ────────────────────────────────────────────────────────────

    private CarteMembreDTO buildCarteEtudiant(Etudiant e) {
        // Génère et persiste le token si absent (membres existants avant la mise à jour)
        if (e.getQrCodeToken() == null) {
            e.setQrCodeToken(UUID.randomUUID().toString());
            e = etudiantRepository.save(e);
        }

        CarteMembreDTO dto = new CarteMembreDTO();
        dto.setId(e.getId());
        dto.setNumeroMembre(String.format("MEMBRE-DASC-%06d", e.getId()));
        dto.setType("ETUDIANT");

        String tp = (e.getUtilisateur() != null) ? e.getUtilisateur().getTypePratiquant() : "ETUDIANT";
        dto.setTypePratiquant(formatType(tp));

        dto.setNom(e.getNom());
        dto.setPrenom(e.getPrenom());
        dto.setEmail(e.getEmail());
        dto.setTelephone(e.getTelephone());
        dto.setPhoto(e.getPhoto());
        dto.setMatricule(e.getMatricule());
        dto.setFaculte(e.getFaculte());
        dto.setDepartement(e.getDepartement());
        dto.setNiveau(e.getNiveau());
        dto.setSexe(e.getSexe());
        dto.setStatut(e.getStatut() != null ? e.getStatut() : "ACTIF");
        dto.setValidite(validite(dto.getStatut()));

        if (e.getDateInscription() != null)
            dto.setDateInscription(e.getDateInscription().toLocalDate().toString());

        // Première activité inscrite
        List<InscriptionActivite> inscriptions = inscriptionActiviteRepository.findByEtudiantId(e.getId());
        inscriptions.stream()
                .filter(i -> i.getActivite() != null)
                .findFirst()
                .ifPresent(i -> dto.setActivitePrincipale(i.getActivite().getNom()));

        // Dernière mensualité connue
        List<Paiement> mensualites = paiementRepository
                .findByEtudiantIdAndTypePaiementOrderByMoisConcerneDesc(e.getId(), "MENSUALITE");
        if (!mensualites.isEmpty()) {
            dto.setDerniereMensualite(mensualites.get(0).getMoisConcerne());
            dto.setDerniereMensualiteStatut(mensualites.get(0).getStatut());
        }

        dto.setQrCodeToken(e.getQrCodeToken());
        dto.setQrCodeImage(qrCode(e.getQrCodeToken()));
        return dto;
    }

    private CarteMembreDTO buildCarteMembre(Membre m) {
        // Génère et persiste le token si absent
        if (m.getQrCodeToken() == null) {
            m.setQrCodeToken(UUID.randomUUID().toString());
            m = membreRepository.save(m);
        }

        CarteMembreDTO dto = new CarteMembreDTO();
        dto.setId(m.getId());
        dto.setNumeroMembre(String.format("AUTRE-DASC-%06d", m.getId()));
        dto.setType("AUTRE");
        dto.setTypePratiquant("Membre");
        dto.setNom(m.getNom());
        dto.setPrenom(m.getPrenom());
        dto.setEmail(m.getEmail());
        dto.setTelephone(m.getTelephone());
        dto.setSexe(m.getSexe());
        dto.setStatut(m.getStatut() != null ? m.getStatut() : "ACTIF");
        dto.setValidite(validite(dto.getStatut()));
        if (m.getCreatedAt() != null)
            dto.setDateInscription(m.getCreatedAt().toLocalDate().toString());
        dto.setQrCodeToken(m.getQrCodeToken());
        dto.setQrCodeImage(qrCode(m.getQrCodeToken()));
        return dto;
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private String validite(String statut) {
        return switch (statut) {
            case "ACTIF"   -> "ACTIVE";
            case "INACTIF" -> "EXPIREE";
            default        -> "INACTIVE";
        };
    }

    private String formatType(String tp) {
        if (tp == null) return "Étudiant(e)";
        return switch (tp) {
            case "ETUDIANT"                -> "Étudiant(e)";
            case "ENSEIGNANT"              -> "Enseignant(e)";
            case "PERSONNEL_ADMINISTRATIF" -> "Personnel administratif";
            case "EXTERNE"                 -> "Membre externe";
            default                        -> tp;
        };
    }

    private String qrCode(String token) {
        try {
            // Le QR encode une URL complète pour qu'un téléphone ouvre directement la page de vérification.
            // Compatibilité ascendante : le backend accepte aussi l'UUID seul (anciennes cartes).
            String contenu = qrBaseUrl.replaceAll("/+$", "") + "/verification-carte?token=" + token;
            QRCodeWriter writer = new QRCodeWriter();
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.MARGIN, 1);
            BitMatrix matrix = writer.encode(contenu, BarcodeFormat.QR_CODE, 250, 250, hints);
            BufferedImage img = MatrixToImageWriter.toBufferedImage(matrix);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(img, "PNG", baos);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (Exception ex) {
            return null;
        }
    }
}

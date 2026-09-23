package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.ForgotPasswordRequest;
import com.salle.backend_salle_sport.dto.ResetPasswordRequest;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.PasswordResetToken;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.PasswordResetTokenRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

@Service
public class PasswordResetService {

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private PasswordResetTokenRepository tokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    @Transactional
    public void processForgotPassword(ForgotPasswordRequest request) {
        Optional<Utilisateur> optional = utilisateurRepository.findByEmail(request.getEmail());
        if (optional.isEmpty()) {
            return; // réponse générique identique — évite l'énumération des comptes
        }
        Utilisateur user = optional.get();
        String prenom = resolvePrenom(user);

        if ("GOOGLE".equals(user.getProvider())) {
            try {
                emailService.sendGoogleAccountInfoEmail(user.getEmail(), prenom);
            } catch (Exception e) {
                // ne pas révéler l'erreur à l'appelant
            }
            return;
        }

        // provider = LOCAL → réinitialisation normale
        tokenRepository.invalidateAllForUser(user);

        String rawToken = UUID.randomUUID().toString() + "-" + System.nanoTime();
        String tokenHash = sha256(rawToken);

        PasswordResetToken prt = PasswordResetToken.builder()
                .tokenHash(tokenHash)
                .utilisateur(user)
                .expiration(LocalDateTime.now().plusMinutes(30))
                .used(false)
                .build();
        tokenRepository.save(prt);

        try {
            emailService.sendPasswordResetEmail(user.getEmail(), rawToken, prenom);
        } catch (Exception e) {
            // ne pas révéler l'erreur à l'appelant
        }
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Les mots de passe ne correspondent pas");
        }

        String tokenHash = sha256(request.getToken());
        PasswordResetToken prt = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new IllegalArgumentException("Lien de réinitialisation invalide ou expiré"));

        if (prt.isUsed()) {
            throw new IllegalArgumentException("Ce lien a déjà été utilisé");
        }
        if (prt.getExpiration().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Ce lien a expiré");
        }

        Utilisateur user = prt.getUtilisateur();
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        utilisateurRepository.save(user);

        prt.setUsed(true);
        tokenRepository.save(prt);
    }

    private String resolvePrenom(Utilisateur user) {
        return etudiantRepository.findByEmail(user.getEmail())
                .map(Etudiant::getPrenom)
                .orElse("");
    }

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new RuntimeException("Erreur de hashage SHA-256", e);
        }
    }
}

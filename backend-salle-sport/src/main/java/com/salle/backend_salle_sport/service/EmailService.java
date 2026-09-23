package com.salle.backend_salle_sport.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String from;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    public void sendPasswordResetEmail(String to, String rawToken, String prenom) {
        String lien = frontendUrl + "/auth/reset-password?token=" + rawToken;
        String sujet = "Réinitialisation de votre mot de passe — DASC";
        String corps = "Bonjour " + prenom + ",\n\n"
                + "Vous avez demandé la réinitialisation de votre mot de passe.\n\n"
                + "Cliquez sur ce lien (valable 30 minutes) :\n"
                + lien + "\n\n"
                + "Si vous n'avez pas effectué cette demande, ignorez cet email.\n\n"
                + "L'équipe DASC — Université Gaston Berger";
        sendEmail(to, sujet, corps);
    }

    public void sendGoogleAccountInfoEmail(String to, String prenom) {
        String sujet = "Connexion à votre compte DASC";
        String corps = "Bonjour " + prenom + ",\n\n"
                + "Votre compte DASC utilise Google pour l'authentification.\n"
                + "Vous n'avez pas de mot de passe local — il n'est donc pas possible\n"
                + "de le réinitialiser.\n\n"
                + "Pour vous connecter, utilisez le bouton « Continuer avec Google »\n"
                + "sur la page de connexion.\n\n"
                + "L'équipe DASC — Université Gaston Berger";
        sendEmail(to, sujet, corps);
    }

    private void sendEmail(String to, String sujet, String corps) {
        if (mailSender == null) {
            log.warn("JavaMailSender non configuré — email non envoyé à {}", to);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(sujet);
        message.setText(corps);
        mailSender.send(message);
        log.info("Email envoyé à {}", to);
    }
}

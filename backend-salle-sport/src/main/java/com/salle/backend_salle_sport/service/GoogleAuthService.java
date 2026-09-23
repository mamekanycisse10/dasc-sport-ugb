package com.salle.backend_salle_sport.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Stream;

@Service
public class GoogleAuthService {

    private static final Logger log = LoggerFactory.getLogger(GoogleAuthService.class);

    @Value("${google.client.id.web}")
    private String webClientId;

    @Value("${google.client.id.android:}")
    private String androidClientId;

    @Value("${google.client.id.ios:}")
    private String iosClientId;

    // Verifier singleton — les clés publiques Google sont téléchargées une seule fois et mises en cache
    private GoogleIdTokenVerifier verifier;

    @PostConstruct
    public void init() {
        List<String> audiences = Stream.of(webClientId, androidClientId, iosClientId)
                .filter(id -> id != null && !id.isBlank() && !id.startsWith("CONFIGURER"))
                .toList();

        if (audiences.isEmpty()) {
            log.warn("Aucun Google Client ID valide configuré — authentification Google désactivée");
            return;
        }

        this.verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(audiences)
                .build();

        log.info("GoogleIdTokenVerifier initialisé avec {} audience(s) : {}", audiences.size(), audiences);
    }

    /**
     * Vérifie cryptographiquement un Google ID Token :
     * - signature JWT (clés publiques Google via JWKS)
     * - issuer (accounts.google.com)
     * - audience (Client IDs configurés)
     * - expiration
     * - email_verified
     */
    public GoogleIdToken.Payload verifyIdToken(String rawIdToken) {
        if (verifier == null) {
            throw new IllegalStateException(
                    "Aucun Google Client ID valide configuré dans application.properties");
        }

        try {
            GoogleIdToken token = verifier.verify(rawIdToken);
            if (token == null) {
                throw new IllegalArgumentException("Token Google invalide ou expiré");
            }

            GoogleIdToken.Payload payload = token.getPayload();
            if (!Boolean.TRUE.equals(payload.getEmailVerified())) {
                throw new IllegalArgumentException("L'email Google n'est pas vérifié");
            }

            log.debug("Token Google valide pour l'email : {}", payload.getEmail());
            return payload;

        } catch (IllegalArgumentException | IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.error("Erreur vérification token Google", e);
            throw new IllegalArgumentException("Erreur de vérification du token Google");
        }
    }
}

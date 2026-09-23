package com.salle.backend_salle_sport.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.salle.backend_salle_sport.dto.AuthResponse;
import com.salle.backend_salle_sport.dto.GoogleLoginRequest;
import com.salle.backend_salle_sport.dto.LoginRequest;
import com.salle.backend_salle_sport.dto.RegisterRequest;
import com.salle.backend_salle_sport.entity.Etudiant;
import com.salle.backend_salle_sport.entity.Role;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.exception.ProviderConflictException;
import com.salle.backend_salle_sport.repository.EtudiantRepository;
import com.salle.backend_salle_sport.repository.UtilisateurRepository;
import com.salle.backend_salle_sport.security.JwtService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private HistoriqueService historiqueService;

    @Autowired
    private GoogleAuthService googleAuthService;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );
        Utilisateur user = utilisateurRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setLoginCount(user.getLoginCount() == null ? 1 : user.getLoginCount() + 1);
        user.setDerniereConnexion(java.time.LocalDateTime.now());
        utilisateurRepository.save(user);
        String token = jwtService.generateToken(user);

        String nom = "Admin";
        String prenom = "";
        Long userId = user.getId();

        if (user.getRole() == Role.ROLE_ETUDIANT) {
            Etudiant etudiant = etudiantRepository.findByEmail(request.getEmail()).orElse(null);
            if (etudiant != null) {
                nom = etudiant.getNom();
                prenom = etudiant.getPrenom();
                userId = etudiant.getId();
            }
        }

        historiqueService.enregistrer(request.getEmail(), "CONNEXION", "UTILISATEUR", null, "Connexion réussie");

        return new AuthResponse(token, user.getEmail(), user.getRole().name(), nom, prenom, userId);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (utilisateurRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new RuntimeException("Email déjà utilisé");
        }

        String typePratiquant = (request.getTypePratiquant() != null && !request.getTypePratiquant().isBlank())
                ? request.getTypePratiquant() : "ETUDIANT";

        Utilisateur utilisateur = new Utilisateur();
        utilisateur.setEmail(request.getEmail());
        utilisateur.setPassword(passwordEncoder.encode(request.getPassword()));
        utilisateur.setRole(Role.ROLE_ETUDIANT);
        utilisateur.setActif(true);
        utilisateur.setTypePratiquant(typePratiquant);
        utilisateur.setProvider("LOCAL");
        utilisateur = utilisateurRepository.save(utilisateur);

        Etudiant etudiant = new Etudiant();
        etudiant.setNom(request.getNom());
        etudiant.setPrenom(request.getPrenom());
        etudiant.setEmail(request.getEmail());
        etudiant.setTelephone(request.getTelephone());
        etudiant.setSexe(request.getSexe());
        etudiant.setStatut("ACTIF");
        etudiant.setUtilisateur(utilisateur);
        // Champs académiques uniquement pour les étudiants UGB
        if ("ETUDIANT".equals(typePratiquant)) {
            etudiant.setFaculte(request.getFaculte());
            etudiant.setDepartement(request.getDepartement());
            etudiant.setNiveau(request.getNiveau());
            etudiant.setMatricule(request.getMatricule());
        }
        etudiant = etudiantRepository.save(etudiant);

        String token = jwtService.generateToken(utilisateur);
        historiqueService.enregistrer(request.getEmail(), "CREATION", "ETUDIANT", etudiant.getId(), "Inscription réussie");

        return new AuthResponse(token, utilisateur.getEmail(), utilisateur.getRole().name(),
                etudiant.getNom(), etudiant.getPrenom(), etudiant.getId());
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        // 1. Vérification cryptographique du token Google
        GoogleIdToken.Payload payload = googleAuthService.verifyIdToken(request.getIdToken());

        String email = payload.getEmail();
        String googleId = payload.getSubject();
        String prenom = resolveGoogleField(payload, "given_name", email.split("@")[0]);
        String nom = resolveGoogleField(payload, "family_name", "");

        // 2. Recherche d'un compte existant par email
        Optional<Utilisateur> existing = utilisateurRepository.findByEmail(email);

        Utilisateur user;
        Etudiant etudiant;

        if (existing.isPresent()) {
            user = existing.get();

            // Conflit : compte LOCAL existant — ne jamais écraser
            if ("LOCAL".equals(user.getProvider())) {
                throw new ProviderConflictException(
                        "Un compte existe déjà avec cet email. Connectez-vous avec votre email et mot de passe.");
            }

            // Compte GOOGLE existant — mise à jour des infos de connexion
            user.setGoogleId(googleId);
            user.setLoginCount(user.getLoginCount() == null ? 1 : user.getLoginCount() + 1);
            user.setDerniereConnexion(java.time.LocalDateTime.now());
            utilisateurRepository.save(user);
            etudiant = etudiantRepository.findByEmail(email).orElse(null);

        } else {
            // Nouveau compte GOOGLE — jamais ADMIN
            user = new Utilisateur();
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setRole(Role.ROLE_ETUDIANT);
            user.setActif(true);
            user.setProvider("GOOGLE");
            user.setGoogleId(googleId);
            user.setTypePratiquant("ETUDIANT");
            user = utilisateurRepository.save(user);

            etudiant = new Etudiant();
            etudiant.setNom(nom.isBlank() ? " " : nom);
            etudiant.setPrenom(prenom);
            etudiant.setEmail(email);
            etudiant.setStatut("ACTIF");
            etudiant.setUtilisateur(user);
            etudiant = etudiantRepository.save(etudiant);
        }

        // 3. Génération du JWT DASC identique à la connexion classique
        String token = jwtService.generateToken(user);

        String finalNom = (etudiant != null) ? etudiant.getNom() : nom;
        String finalPrenom = (etudiant != null) ? etudiant.getPrenom() : prenom;
        Long userId = (etudiant != null) ? etudiant.getId() : user.getId();

        historiqueService.enregistrer(email, "CONNEXION", "UTILISATEUR", null, "Connexion Google réussie");

        return new AuthResponse(token, user.getEmail(), user.getRole().name(), finalNom, finalPrenom, userId);
    }

    private String resolveGoogleField(GoogleIdToken.Payload payload, String field, String fallback) {
        Object value = payload.get(field);
        if (value instanceof String s && !s.isBlank()) return s;
        return fallback;
    }
}

package com.salle.backend_salle_sport.config;

import com.salle.backend_salle_sport.entity.*;
import com.salle.backend_salle_sport.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

@Configuration
public class DataInitializer {

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Bean
    public CommandLineRunner initData(
            UtilisateurRepository utilisateurRepository,
            CoachRepository coachRepository,
            ActiviteRepository activiteRepository,
            AnnonceRepository annonceRepository
    ) {
        return args -> {
            // Create admin user if none exists, or restore ROLE_ADMIN if it was accidentally changed
            var adminOpt = utilisateurRepository.findByEmail("admin@ugb.edu.sn");
            if (adminOpt.isEmpty()) {
                Utilisateur admin = new Utilisateur();
                admin.setEmail("admin@ugb.edu.sn");
                admin.setPassword(passwordEncoder.encode("admin123"));
                admin.setRole(Role.ROLE_ADMIN);
                admin.setActif(true);
                utilisateurRepository.save(admin);
                System.out.println("Admin user created: admin@ugb.edu.sn / admin123");
            } else {
                Utilisateur admin = adminOpt.get();
                boolean updated = false;
                if (admin.getRole() != Role.ROLE_ADMIN) {
                    admin.setRole(Role.ROLE_ADMIN);
                    updated = true;
                }
                if (!Boolean.TRUE.equals(admin.getActif())) {
                    admin.setActif(true);
                    updated = true;
                }
                // Réinitialiser le mot de passe admin au démarrage (mot de passe canonique)
                admin.setPassword(passwordEncoder.encode("admin123"));
                utilisateurRepository.save(admin);
                System.out.println("Admin password reset to admin123 for admin@ugb.edu.sn");
            }

            // Create sample coaches if none exist
            if (coachRepository.count() == 0) {
                Coach coach1 = new Coach();
                coach1.setNom("Diallo");
                coach1.setPrenom("Mamadou");
                coach1.setSpecialite("Fitness & Musculation");
                coach1.setExperience("5 ans");
                coach1.setEmail("m.diallo@ugb.edu.sn");
                coach1.setTelephone("77 123 45 67");
                coach1.setStatut("ACTIF");
                coach1 = coachRepository.save(coach1);

                Coach coach2 = new Coach();
                coach2.setNom("Ndiaye");
                coach2.setPrenom("Fatou");
                coach2.setSpecialite("Yoga & Bien-être");
                coach2.setExperience("3 ans");
                coach2.setEmail("f.ndiaye@ugb.edu.sn");
                coach2.setTelephone("78 234 56 78");
                coach2.setStatut("ACTIF");
                coach2 = coachRepository.save(coach2);

                Coach coach3 = new Coach();
                coach3.setNom("Sow");
                coach3.setPrenom("Ibrahim");
                coach3.setSpecialite("Arts Martiaux");
                coach3.setExperience("8 ans");
                coach3.setEmail("i.sow@ugb.edu.sn");
                coach3.setTelephone("76 345 67 89");
                coach3.setStatut("ACTIF");
                coach3 = coachRepository.save(coach3);

                System.out.println("3 coaches created");

                // Create sample activities if none exist
                if (activiteRepository.count() == 0) {
                    Activite activite1 = new Activite();
                    activite1.setNom("Yoga");
                    activite1.setDescription("Cours de yoga relaxation pour tous les niveaux. Améliorez votre souplesse et votre bien-être mental.");
                    activite1.setCoach(coach2);
                    activite1.setSalle("Salle A");
                    activite1.setHoraire("Lundi/Mercredi/Vendredi 08h00-09h00");
                    activite1.setDuree(60);
                    activite1.setMaxPersonnes(20);
                    activite1.setPrix(2000.0);
                    activite1.setNiveau("TOUS_NIVEAUX");
                    activite1.setStatut("ACTIF");
                    activiteRepository.save(activite1);

                    Activite activite2 = new Activite();
                    activite2.setNom("Musculation");
                    activite2.setDescription("Entraînement intensif de musculation avec machines et poids libres.");
                    activite2.setCoach(coach1);
                    activite2.setSalle("Salle B");
                    activite2.setHoraire("Mardi/Jeudi/Samedi 14h00-16h00");
                    activite2.setDuree(120);
                    activite2.setMaxPersonnes(15);
                    activite2.setPrix(3000.0);
                    activite2.setNiveau("INTERMEDIAIRE");
                    activite2.setStatut("ACTIF");
                    activiteRepository.save(activite2);

                    Activite activite3 = new Activite();
                    activite3.setNom("Cardio");
                    activite3.setDescription("Séance cardio dynamique et énergique pour améliorer votre endurance.");
                    activite3.setCoach(coach1);
                    activite3.setSalle("Salle C");
                    activite3.setHoraire("Lundi/Mercredi/Vendredi 17h00-18h00");
                    activite3.setDuree(60);
                    activite3.setMaxPersonnes(25);
                    activite3.setPrix(1500.0);
                    activite3.setNiveau("DEBUTANT");
                    activite3.setStatut("ACTIF");
                    activiteRepository.save(activite3);

                    Activite activite4 = new Activite();
                    activite4.setNom("Arts Martiaux");
                    activite4.setDescription("Initiation et perfectionnement aux arts martiaux mixtes.");
                    activite4.setCoach(coach3);
                    activite4.setSalle("Salle D");
                    activite4.setHoraire("Mardi/Samedi 10h00-12h00");
                    activite4.setDuree(120);
                    activite4.setMaxPersonnes(12);
                    activite4.setPrix(2500.0);
                    activite4.setNiveau("TOUS_NIVEAUX");
                    activite4.setStatut("ACTIF");
                    activiteRepository.save(activite4);

                    System.out.println("4 activites created");
                }
            }

            // Create sample announcements if none exist
            if (annonceRepository.count() == 0) {
                Annonce annonce1 = new Annonce();
                annonce1.setTitre("Bienvenue à la Salle de Sport UGB!");
                annonce1.setContenu("La salle de sport de l'Université Gaston Berger est ouverte à tous les étudiants. Venez découvrir nos activités et profitez de nos installations modernes.");
                annonce1.setType("INFORMATION");
                annonce1.setActif(true);
                annonceRepository.save(annonce1);

                Annonce annonce2 = new Annonce();
                annonce2.setTitre("Nouveaux cours de Yoga disponibles");
                annonce2.setContenu("Des cours de yoga sont maintenant disponibles les lundis, mercredis et vendredis de 08h00 à 09h00. Inscriptions ouvertes!");
                annonce2.setType("COURS");
                annonce2.setActif(true);
                annonceRepository.save(annonce2);

                Annonce annonce3 = new Annonce();
                annonce3.setTitre("Horaires de la salle");
                annonce3.setContenu("La salle de sport est ouverte du lundi au samedi de 07h00 à 20h00. Le dimanche de 09h00 à 16h00.");
                annonce3.setType("HORAIRES");
                annonce3.setActif(true);
                annonceRepository.save(annonce3);

                System.out.println("3 annonces created");
            }
        };
    }
}

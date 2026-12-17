package com.salle.backend_salle_sport.config;

import com.salle.backend_salle_sport.security.JwtAuthFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.CrossOriginOpenerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthFilter jwtAuthFilter;

    @Autowired
    private UserDetailsService userDetailsService;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, CorsConfigurationSource corsConfigurationSource) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .headers(headers -> headers
                        .crossOriginOpenerPolicy(coop -> coop
                                .policy(CrossOriginOpenerPolicyHeaderWriter.CrossOriginOpenerPolicy.SAME_ORIGIN_ALLOW_POPUPS)
                        )
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"message\":\"Non authentifié\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"message\":\"Accès refusé.\"}");
                        })
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/files/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/activites/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/annonces/actives").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/annonces/{id}").permitAll()
                        // Témoignages : lecture publique des publiés, envoi réservé aux authentifiés, modération admin
                        .requestMatchers(HttpMethod.GET, "/api/temoignages/publies").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/temoignages").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/temoignages").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/temoignages/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/temoignages/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/coachs/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/qr-codes-wave").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/wave-config").permitAll()
                        // Messages publics (sans token)
                        .requestMatchers(HttpMethod.POST, "/api/messages/public").permitAll()
                        // Messages étudiant (réservé aux étudiants — l'admin ne peut pas envoyer via cet endpoint)
                        .requestMatchers(HttpMethod.GET, "/api/messages/mes-messages").hasRole("ETUDIANT")
                        .requestMatchers(HttpMethod.POST, "/api/messages").hasRole("ETUDIANT")
                        .requestMatchers(HttpMethod.PATCH, "/api/messages/*/lu-etudiant").hasRole("ETUDIANT")
                        // Paiements étudiant (réservé aux étudiants — doit précéder la règle ADMIN générale ci-dessous)
                        .requestMatchers(HttpMethod.GET, "/api/paiements/mes-paiements").hasRole("ETUDIANT")
                        .requestMatchers(HttpMethod.POST, "/api/paiements/*/soumettre").hasRole("ETUDIANT")
                        // Notifications admin seulement
                        .requestMatchers("/api/notifications", "/api/notifications/**").hasRole("ADMIN")
                        // Heartbeat — tout utilisateur connecté (étudiant ou admin)
                        .requestMatchers(HttpMethod.POST, "/api/utilisateurs/heartbeat").authenticated()
                        // Zones admin
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/utilisateurs/**").hasRole("ADMIN")
                        .requestMatchers("/api/dashboard/**").hasRole("ADMIN")
                        .requestMatchers("/api/paiements/**").hasRole("ADMIN")
                        .requestMatchers("/api/historique/**").hasRole("ADMIN")
                        // Activités (lecture publique déjà permise, écriture admin)
                        .requestMatchers(HttpMethod.POST, "/api/activites/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/activites/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/activites/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/activites/**").hasRole("ADMIN")
                        // Coachs (lecture publique déjà permise, écriture admin)
                        .requestMatchers(HttpMethod.POST, "/api/coachs/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/coachs/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/coachs/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/coachs/**").hasRole("ADMIN")
                        // Étudiants — photo upload/delete ouverts à tout utilisateur authentifié
                        .requestMatchers(HttpMethod.POST, "/api/etudiants/*/photo").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/etudiants/*/photo").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/etudiants/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/etudiants").hasRole("ADMIN")
                        // Messages admin (lecture/modification/suppression)
                        .requestMatchers(HttpMethod.GET, "/api/messages/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/messages/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/messages/**").hasRole("ADMIN")
                        // QR Codes Wave (un par montant) : lecture publique déjà permise, écriture admin
                        .requestMatchers(HttpMethod.POST, "/api/qr-codes-wave").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/qr-codes-wave/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/qr-codes-wave/**").hasRole("ADMIN")
                        // Numéro Wave officiel : lecture publique déjà permise, écriture admin
                        .requestMatchers(HttpMethod.PUT, "/api/wave-config").hasRole("ADMIN")
                        // Réservations : seule l'administration peut accepter/refuser/supprimer.
                        // L'étudiant ne peut qu'annuler sa propre demande.
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/valider").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/refuser").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/reservations/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/annuler").hasRole("ETUDIANT")
                        // Annonces admin
                        .requestMatchers(HttpMethod.GET, "/api/annonces").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/annonces/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/annonces/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/annonces/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/annonces/**").hasRole("ADMIN")
                        // Mensualités — endpoints étudiant
                        .requestMatchers(HttpMethod.GET, "/api/mensualites/paiement-scan").hasRole("ETUDIANT")
                        .requestMatchers(HttpMethod.GET, "/api/mensualites/mes-mensualites").hasRole("ETUDIANT")
                        .requestMatchers(HttpMethod.POST, "/api/mensualites/payer-par-scan").hasRole("ETUDIANT")
                        // Mensualités — reste admin uniquement
                        .requestMatchers("/api/mensualites/**").hasRole("ADMIN")
                        // Événements culturels : lecture publique des publiés, gestion admin
                        .requestMatchers(HttpMethod.GET, "/api/evenements-culturels/publies").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/evenements-culturels/{id}").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/evenements-culturels").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/evenements-culturels/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/evenements-culturels/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/evenements-culturels/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/evenements-culturels/**").hasRole("ADMIN")
                        // Inscriptions culturelles
                        .requestMatchers(HttpMethod.GET, "/api/inscriptions-culturelles/etudiant/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/inscriptions-culturelles").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/inscriptions-culturelles/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/inscriptions-culturelles/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/inscriptions-culturelles/**").authenticated()
                        // Vérification publique par QR Code — sans authentification (lecture seule)
                        .requestMatchers(HttpMethod.GET, "/api/public/verification").permitAll()
                        // Vérification des cartes membres par QR Code — admin uniquement
                        .requestMatchers("/api/verification/**").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authenticationProvider(authenticationProvider())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${spring.profiles.active:dev}") String activeProfile,
            @Value("${app.cors.allowed-origins:https://salle-dasc.ugb.edu.sn,capacitor://localhost}") String prodOrigins) {

        CorsConfiguration config = new CorsConfiguration();
        boolean isProd = Arrays.stream(activeProfile.split(","))
                .map(String::trim)
                .anyMatch("prod"::equalsIgnoreCase);

        if (isProd) {
            // Production : origines exactes uniquement, pas de joker avec allowCredentials(true).
            List<String> origins = Arrays.stream(prodOrigins.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
            config.setAllowedOrigins(origins);
        } else {
            // Développement : localhost pour le PC, + plages IP locales pour les téléphones sur le même Wi-Fi
            config.setAllowedOriginPatterns(List.of(
                "http://localhost:*",
                "http://localhost",          // Capacitor Android (http scheme)
                "capacitor://localhost",     // Capacitor iOS (capacitor scheme)
                "ionic://localhost",         // compatibilité Ionic/Capacitor iOS
                "https://localhost",         // Capacitor iOS HTTPS
                "http://127.0.0.1:*",
                "http://192.168.*:*",
                "http://10.*:*",
                "http://172.16.*:*",
                "http://172.17.*:*",
                "http://172.18.*:*",
                "http://172.19.*:*",
                "http://172.20.*:*",
                "http://172.21.*:*",
                "http://172.22.*:*",
                "http://172.23.*:*",
                "http://172.24.*:*",
                "http://172.25.*:*",
                "http://172.26.*:*",
                "http://172.27.*:*",
                "http://172.28.*:*",
                "http://172.29.*:*",
                "http://172.30.*:*",
                "http://172.31.*:*"
            ));
        }

        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}

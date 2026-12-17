package com.salle.backend_salle_sport.web;

import com.salle.backend_salle_sport.config.SecurityConfig;
import com.salle.backend_salle_sport.controller.MensualiteController;
import com.salle.backend_salle_sport.controller.PaiementController;
import com.salle.backend_salle_sport.dto.ConfirmerPaiementScanDTO;
import com.salle.backend_salle_sport.exception.ConflictException;
import com.salle.backend_salle_sport.exception.GlobalExceptionHandler;
import com.salle.backend_salle_sport.exception.ResourceNotFoundException;
import com.salle.backend_salle_sport.security.JwtAuthFilter;
import com.salle.backend_salle_sport.security.JwtService;
import com.salle.backend_salle_sport.service.MensualiteService;
import com.salle.backend_salle_sport.service.PaiementService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.blankOrNullString;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {MensualiteController.class, PaiementController.class})
@AutoConfigureMockMvc
@Import({SecurityConfig.class, JwtAuthFilter.class, GlobalExceptionHandler.class})
class ApiErrorContractIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MensualiteService mensualiteService;

    @MockitoBean
    private PaiementService paiementService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void shouldReturn401WithExactMessageWhenUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/mensualites/suivi"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Non authentifié"));
    }

    @Test
    @WithMockUser(username = "etudiant@test.sn", roles = "ETUDIANT")
    void shouldReturn403FromSecurityConfigOnAdminEndpoint() throws Exception {
        // /api/paiements/** est ADMIN-only (SecurityConfig). PaiementController est inclus
        // pour que le mapping existe et que le refus vienne bien de la sécurité (pas 404).
        mockMvc.perform(get("/api/paiements"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message", not(blankOrNullString())));
    }

    @Test
    @WithMockUser(username = "etudiant@test.sn", roles = "ETUDIANT")
    void shouldReturn400WhenScanPayloadFailsValidation() throws Exception {
        String invalidPayload = """
                {
                  "moisConcerne": "2026/12",
                  "montant": 5000,
                  "reference": "",
                  "modePaiement": "WAVE"
                }
                """;

        mockMvc.perform(post("/api/mensualites/payer-par-scan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message", not(blankOrNullString())));
    }

    @Test
    @WithMockUser(username = "etudiant@test.sn", roles = "ETUDIANT")
    void shouldReturn409WhenPaymentAlreadyExists() throws Exception {
        doThrow(new ConflictException("Paiement déjà enregistré pour ce mois."))
                .when(mensualiteService)
                .payerParScan(any(String.class), nullable(Long.class), any(ConfirmerPaiementScanDTO.class));

        String validShapePayload = """
                {
                  "moisConcerne": "2026-12",
                  "montant": 5000,
                  "reference": "WAVE-REF-001",
                  "modePaiement": "WAVE"
                }
                """;

        mockMvc.perform(post("/api/mensualites/payer-par-scan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validShapePayload))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Paiement déjà enregistré pour ce mois."));
    }

    @Test
    @WithMockUser(username = "etudiant@test.sn", roles = "ETUDIANT")
    void shouldReturn404WhenResourceIsNotFound() throws Exception {
        doThrow(new ResourceNotFoundException("Configuration QR introuvable."))
                .when(mensualiteService)
                .payerParScan(any(String.class), nullable(Long.class), any(ConfirmerPaiementScanDTO.class));

        String validShapePayload = """
                {
                  "moisConcerne": "2026-12",
                  "montant": 5000,
                  "reference": "WAVE-REF-404",
                  "modePaiement": "WAVE"
                }
                """;

        mockMvc.perform(post("/api/mensualites/payer-par-scan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validShapePayload))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Configuration QR introuvable."))
                .andExpect(content().string(not(containsString("Exception"))))
                .andExpect(content().string(not(containsString("at com.salle."))));
    }

    @Test
    @WithMockUser(username = "etudiant@test.sn", roles = "ETUDIANT")
    void shouldReturnGeneric500WithoutSqlOrStacktraceLeak() throws Exception {
        doThrow(new RuntimeException("SQLSyntaxErrorException: table `salle_db`.`mensualites` doesn't exist"))
                .when(mensualiteService)
                .payerParScan(any(String.class), nullable(Long.class), any(ConfirmerPaiementScanDTO.class));

        String validShapePayload = """
                {
                  "moisConcerne": "2026-12",
                  "montant": 5000,
                  "reference": "WAVE-REF-500",
                  "modePaiement": "WAVE"
                }
                """;

        mockMvc.perform(post("/api/mensualites/payer-par-scan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validShapePayload))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Une erreur interne est survenue."))
                .andExpect(content().string(not(containsString("SQLSyntaxErrorException"))))
                .andExpect(content().string(not(containsString("mensualites` doesn't exist"))))
                .andExpect(content().string(not(containsString("at com.salle."))));
    }
}

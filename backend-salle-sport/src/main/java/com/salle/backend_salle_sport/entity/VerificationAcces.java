package com.salle.backend_salle_sport.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "verifications_acces")
@Data
@NoArgsConstructor
public class VerificationAcces {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "membre_id")
    private Long membreId;

    @Column(name = "membre_type", length = 20)
    private String membreType; // ETUDIANT | AUTRE

    @Column(name = "membre_nom", nullable = false)
    private String membreNom;

    @Column(name = "membre_prenom", nullable = false)
    private String membrePrenom;

    @Column(name = "acces_autorise", nullable = false)
    private boolean accesAutorise;

    @Column(name = "motif_refus", length = 512)
    private String motifRefus;

    @Column(name = "agent_email", length = 255)
    private String agentEmail;

    @Column(name = "date_controle", nullable = false)
    private LocalDateTime dateControle;

    @PrePersist
    public void prePersist() {
        if (dateControle == null) dateControle = LocalDateTime.now();
    }
}

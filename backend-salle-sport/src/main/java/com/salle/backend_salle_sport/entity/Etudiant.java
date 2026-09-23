package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "etudiants")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Etudiant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String photo;

    @Column(unique = true)
    private String matricule;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(unique = true, nullable = false)
    private String email;

    @Column
    private String telephone;

    @Column
    private String faculte;

    @Column
    private String departement;

    @Column
    private String niveau;

    @Column
    private String sexe;

    @Column(name = "qr_code_token", unique = true)
    private String qrCodeToken;

    @Column(name = "date_inscription")
    private LocalDateTime dateInscription;

    @Column
    @Builder.Default
    private String statut = "ACTIF";

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "utilisateur_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "password"})
    private Utilisateur utilisateur;

    @PrePersist
    public void prePersist() {
        if (dateInscription == null) {
            dateInscription = LocalDateTime.now();
        }
        if (statut == null) {
            statut = "ACTIF";
        }
        if (qrCodeToken == null) {
            qrCodeToken = UUID.randomUUID().toString();
        }
    }
}

package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "historique")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Historique {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "utilisateur_email")
    private String utilisateurEmail;

    @Column
    private String action;

    @Column
    private String entite;

    @Column(name = "entite_id")
    private Long entiteId;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "date_action")
    private LocalDateTime dateAction;

    // DEFAULT TRUE : les lignes déjà existantes lors de l'ajout de cette colonne sont
    // considérées comme déjà vues (évite un pic artificiel du badge de notifications).
    @Column(columnDefinition = "BOOLEAN DEFAULT TRUE")
    private Boolean lu;

    @PrePersist
    public void prePersist() {
        if (dateAction == null) {
            dateAction = LocalDateTime.now();
        }
        if (lu == null) {
            lu = false;
        }
    }
}

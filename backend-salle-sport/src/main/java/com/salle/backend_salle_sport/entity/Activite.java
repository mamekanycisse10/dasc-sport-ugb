package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "activites")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Activite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String photo;

    @Column(nullable = false)
    private String nom;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "coach_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Coach coach;

    @Column
    private String salle;

    @Column
    private String horaire;

    @Column
    private Integer duree;

    @Column(name = "max_personnes")
    private Integer maxPersonnes;

    @Column
    private Double prix;

    @Column
    private String niveau;

    @Column
    @Builder.Default
    private String statut = "ACTIF";

    @Column(name = "publie")
    private Boolean publie;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (statut == null) {
            statut = "ACTIF";
        }
        if (publie == null) {
            publie = true;
        }
    }
}

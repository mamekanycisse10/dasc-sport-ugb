package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "evenements_culturels")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class EvenementCulturel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column
    private String categorie;

    @Column(name = "image_url")
    private String imageUrl;

    @Column
    private LocalDate date;

    @Column(name = "heure_debut")
    private String heureDebut;

    @Column(name = "heure_fin")
    private String heureFin;

    @Column
    private String lieu;

    @Column
    private String organisateur;

    @Column
    private Double prix;

    @Column(name = "max_places")
    private Integer maxPlaces;

    @Column(name = "inscription_requise")
    @Builder.Default
    private Boolean inscriptionRequise = false;

    @Column
    @Builder.Default
    private Boolean publie = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (publie == null) publie = true;
        if (inscriptionRequise == null) inscriptionRequise = false;
    }
}

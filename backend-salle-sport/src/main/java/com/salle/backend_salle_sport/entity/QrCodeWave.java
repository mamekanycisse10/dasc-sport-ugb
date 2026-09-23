package com.salle.backend_salle_sport.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * QR Code Wave officiel du club pour un montant précis (même numéro Wave pour tous,
 * mais le montant est pré-encodé dans chaque image de QR Code). Affiché automatiquement
 * sur la page Paiement de l'étudiant selon le montant qu'il doit régler.
 */
@Entity
@Table(name = "qr_codes_wave")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class QrCodeWave {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Double montant;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String image;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void onSave() {
        updatedAt = LocalDateTime.now();
    }
}

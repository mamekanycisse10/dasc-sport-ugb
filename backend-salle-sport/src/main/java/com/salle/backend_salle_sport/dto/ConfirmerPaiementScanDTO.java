package com.salle.backend_salle_sport.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class ConfirmerPaiementScanDTO {

    @NotBlank(message = "Le mois concerné est obligatoire.")
    @Pattern(regexp = "\\d{4}-\\d{2}", message = "Format mois invalide : attendu YYYY-MM")
    private String moisConcerne;    // "YYYY-MM"

    private Double montant;

    @NotBlank(message = "La référence de transaction Wave est obligatoire.")
    private String reference;       // référence transaction Wave (obligatoire)

    private String commentaire;

    // "WAVE" par défaut si absent ; chaîne vide acceptée pour conserver le défaut service.
    @Pattern(regexp = "WAVE|", message = "Mode de paiement non pris en charge.")
    private String modePaiement;
}

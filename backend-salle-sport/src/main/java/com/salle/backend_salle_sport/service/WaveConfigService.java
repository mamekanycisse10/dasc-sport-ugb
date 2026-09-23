package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.WaveConfigDTO;
import com.salle.backend_salle_sport.entity.WaveConfig;
import com.salle.backend_salle_sport.repository.WaveConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WaveConfigService {

    @Autowired
    private WaveConfigRepository repository;

    @Transactional
    public WaveConfigDTO getConfig() {
        WaveConfig config = repository.findTopByOrderByIdAsc().orElseGet(() -> {
            WaveConfig defaut = WaveConfig.builder()
                    .numeroWave("")
                    .beneficiaire("Keur Mame Arame Fall")
                    .build();
            return repository.save(defaut);
        });
        return toDTO(config);
    }

    @Transactional
    public WaveConfigDTO update(String numeroWave, String beneficiaire) {
        WaveConfig config = repository.findTopByOrderByIdAsc().orElseGet(WaveConfig::new);
        if (numeroWave != null) config.setNumeroWave(numeroWave);
        if (beneficiaire != null) config.setBeneficiaire(beneficiaire);
        WaveConfig saved = repository.save(config);
        return toDTO(saved);
    }

    private WaveConfigDTO toDTO(WaveConfig c) {
        WaveConfigDTO dto = new WaveConfigDTO();
        dto.setId(c.getId());
        dto.setNumeroWave(c.getNumeroWave());
        dto.setBeneficiaire(c.getBeneficiaire());
        dto.setUpdatedAt(c.getUpdatedAt());
        return dto;
    }
}

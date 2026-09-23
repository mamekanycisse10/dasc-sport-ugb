package com.salle.backend_salle_sport.service;

import com.salle.backend_salle_sport.dto.QrCodeWaveDTO;
import com.salle.backend_salle_sport.entity.QrCodeWave;
import com.salle.backend_salle_sport.repository.QrCodeWaveRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class QrCodeWaveService {

    @Autowired
    private QrCodeWaveRepository repository;

    public List<QrCodeWaveDTO> findAll() {
        return repository.findAllByOrderByMontantAsc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public QrCodeWaveDTO create(QrCodeWaveDTO dto) {
        if (repository.findFirstByMontant(dto.getMontant()).isPresent()) {
            throw new RuntimeException("Un QR Code existe déjà pour ce montant. Utilisez la fonction de remplacement.");
        }
        QrCodeWave qrCode = new QrCodeWave();
        qrCode.setMontant(dto.getMontant());
        qrCode.setImage(dto.getImage());
        QrCodeWave saved = repository.save(qrCode);
        return toDTO(saved);
    }

    @Transactional
    public QrCodeWaveDTO update(Long id, QrCodeWaveDTO dto) {
        QrCodeWave qrCode = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("QR Code non trouvé avec l'id: " + id));

        if (dto.getMontant() != null && !dto.getMontant().equals(qrCode.getMontant())) {
            repository.findFirstByMontant(dto.getMontant()).ifPresent(existing -> {
                if (!existing.getId().equals(id)) {
                    throw new RuntimeException("Un QR Code existe déjà pour ce montant.");
                }
            });
            qrCode.setMontant(dto.getMontant());
        }
        if (dto.getImage() != null && !dto.getImage().isBlank()) {
            qrCode.setImage(dto.getImage());
        }
        QrCodeWave saved = repository.save(qrCode);
        return toDTO(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new RuntimeException("QR Code non trouvé avec l'id: " + id);
        }
        repository.deleteById(id);
    }

    private QrCodeWaveDTO toDTO(QrCodeWave q) {
        QrCodeWaveDTO dto = new QrCodeWaveDTO();
        dto.setId(q.getId());
        dto.setMontant(q.getMontant());
        dto.setImage(q.getImage());
        dto.setUpdatedAt(q.getUpdatedAt());
        return dto;
    }
}

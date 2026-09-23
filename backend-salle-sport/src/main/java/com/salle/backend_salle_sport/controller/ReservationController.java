package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.ReservationDTO;
import com.salle.backend_salle_sport.service.ReservationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    @Autowired
    private ReservationService reservationService;

    @GetMapping
    public ResponseEntity<List<ReservationDTO>> findAll() {
        return ResponseEntity.ok(reservationService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.findById(id));
    }

    @GetMapping("/etudiant/{etudiantId}")
    public ResponseEntity<List<ReservationDTO>> findByEtudiant(@PathVariable Long etudiantId) {
        return ResponseEntity.ok(reservationService.findByEtudiant(etudiantId));
    }

    @GetMapping("/statut/{statut}")
    public ResponseEntity<List<ReservationDTO>> findByStatut(@PathVariable String statut) {
        return ResponseEntity.ok(reservationService.findByStatut(statut));
    }

    @PostMapping
    public ResponseEntity<ReservationDTO> create(@RequestBody ReservationDTO dto) {
        ReservationDTO created = reservationService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReservationDTO> update(@PathVariable Long id, @RequestBody ReservationDTO dto) {
        return ResponseEntity.ok(reservationService.update(id, dto));
    }

    // Réservé à l'administration (voir SecurityConfig) : décision sur une demande de réservation.
    @PatchMapping("/{id}/valider")
    public ResponseEntity<ReservationDTO> valider(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.valider(id));
    }

    @PatchMapping("/{id}/refuser")
    public ResponseEntity<ReservationDTO> refuser(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.refuser(id));
    }

    // Réservé à l'étudiant (voir SecurityConfig) : annulation de sa propre demande.
    @PatchMapping("/{id}/annuler")
    public ResponseEntity<ReservationDTO> annuler(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.annuler(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        reservationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

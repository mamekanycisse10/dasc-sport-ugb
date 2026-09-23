package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.TemoignageDTO;
import com.salle.backend_salle_sport.service.TemoignageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/temoignages")
public class TemoignageController {

    @Autowired
    private TemoignageService temoignageService;

    @GetMapping("/publies")
    public ResponseEntity<List<TemoignageDTO>> findPublies() {
        return ResponseEntity.ok(temoignageService.findPublies());
    }

    @GetMapping
    public ResponseEntity<List<TemoignageDTO>> findAll() {
        return ResponseEntity.ok(temoignageService.findAll());
    }

    @PostMapping
    public ResponseEntity<TemoignageDTO> create(@RequestBody TemoignageDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(temoignageService.create(dto));
    }

    @PatchMapping("/{id}/publier")
    public ResponseEntity<TemoignageDTO> publier(@PathVariable Long id) {
        return ResponseEntity.ok(temoignageService.publier(id));
    }

    @PatchMapping("/{id}/refuser")
    public ResponseEntity<TemoignageDTO> refuser(@PathVariable Long id) {
        return ResponseEntity.ok(temoignageService.refuser(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        temoignageService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

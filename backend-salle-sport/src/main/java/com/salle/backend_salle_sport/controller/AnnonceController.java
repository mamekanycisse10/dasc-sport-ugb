package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.AnnonceDTO;
import com.salle.backend_salle_sport.service.AnnonceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/annonces")
public class AnnonceController {

    @Autowired
    private AnnonceService annonceService;

    @GetMapping
    public ResponseEntity<List<AnnonceDTO>> findAll() {
        return ResponseEntity.ok(annonceService.findAll());
    }

    @GetMapping("/actives")
    public ResponseEntity<List<AnnonceDTO>> findActives() {
        return ResponseEntity.ok(annonceService.findActives());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AnnonceDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(annonceService.findById(id));
    }

    @PostMapping
    public ResponseEntity<AnnonceDTO> create(@RequestBody AnnonceDTO dto) {
        AnnonceDTO created = annonceService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<AnnonceDTO> update(@PathVariable Long id, @RequestBody AnnonceDTO dto) {
        return ResponseEntity.ok(annonceService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        annonceService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<AnnonceDTO> toggleActif(@PathVariable Long id) {
        return ResponseEntity.ok(annonceService.toggleActif(id));
    }
}

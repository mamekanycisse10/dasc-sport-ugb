package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.ActiviteDTO;
import com.salle.backend_salle_sport.service.ActiviteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/activites")
public class ActiviteController {

    @Autowired
    private ActiviteService activiteService;

    @GetMapping
    public ResponseEntity<List<ActiviteDTO>> findAll() {
        return ResponseEntity.ok(activiteService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ActiviteDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(activiteService.findById(id));
    }

    @GetMapping("/actives")
    public ResponseEntity<List<ActiviteDTO>> findActives() {
        return ResponseEntity.ok(activiteService.findPubliees());
    }

    @GetMapping("/publiees")
    public ResponseEntity<List<ActiviteDTO>> findPubliees() {
        return ResponseEntity.ok(activiteService.findPubliees());
    }

    @PatchMapping("/{id}/publication")
    public ResponseEntity<?> togglePublication(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(activiteService.togglePublication(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Erreur lors du changement de publication: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<ActiviteDTO> create(@RequestBody ActiviteDTO dto) {
        ActiviteDTO created = activiteService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ActiviteDTO> update(@PathVariable Long id, @RequestBody ActiviteDTO dto) {
        return ResponseEntity.ok(activiteService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        activiteService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/image")
    public ResponseEntity<?> uploadImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        try {
            ActiviteDTO updated = activiteService.uploadImage(id, file);
            return ResponseEntity.ok(updated);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Erreur lors de l'enregistrement de l'image."));
        }
    }
}

package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.CoachDTO;
import com.salle.backend_salle_sport.service.CoachService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coachs")
public class CoachController {

    @Autowired
    private CoachService coachService;

    @GetMapping
    public ResponseEntity<List<CoachDTO>> findAll() {
        return ResponseEntity.ok(coachService.findAll());
    }

    @GetMapping("/publies")
    public ResponseEntity<List<CoachDTO>> findPublies() {
        return ResponseEntity.ok(coachService.findPublies());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CoachDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(coachService.findById(id));
    }

    @PatchMapping("/{id}/publication")
    public ResponseEntity<?> togglePublication(@PathVariable Long id) {
        try {
            CoachDTO updated = coachService.togglePublication(id);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Erreur lors du changement de publication: " + e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<CoachDTO> create(@RequestBody CoachDTO dto) {
        CoachDTO created = coachService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CoachDTO> update(@PathVariable Long id, @RequestBody CoachDTO dto) {
        return ResponseEntity.ok(coachService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        coachService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/photo")
    public ResponseEntity<?> uploadPhoto(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(coachService.uploadPhoto(id, file));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}/photo")
    public ResponseEntity<?> deletePhoto(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(coachService.deletePhoto(id));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}

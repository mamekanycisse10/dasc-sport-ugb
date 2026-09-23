package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.EvenementCulturelDTO;
import com.salle.backend_salle_sport.service.EvenementCulturelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/evenements-culturels")
public class EvenementCulturelController {

    @Autowired
    private EvenementCulturelService service;

    @GetMapping
    public ResponseEntity<List<EvenementCulturelDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/publies")
    public ResponseEntity<List<EvenementCulturelDTO>> findPublies() {
        return ResponseEntity.ok(service.findPublies());
    }

    @GetMapping("/nouveaux-depuis")
    public ResponseEntity<List<EvenementCulturelDTO>> nouveauxDepuis(@RequestParam String depuis) {
        try {
            LocalDateTime dt = LocalDateTime.parse(depuis);
            return ResponseEntity.ok(service.nouveauxDepuis(dt));
        } catch (Exception e) {
            return ResponseEntity.ok(List.of());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<EvenementCulturelDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(service.findById(id));
    }

    @PostMapping
    public ResponseEntity<EvenementCulturelDTO> create(@RequestBody EvenementCulturelDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EvenementCulturelDTO> update(@PathVariable Long id, @RequestBody EvenementCulturelDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @PatchMapping("/{id}/publication")
    public ResponseEntity<?> togglePublication(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.togglePublication(id));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.HistoriqueDTO;
import com.salle.backend_salle_sport.service.HistoriqueService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/historique")
public class HistoriqueController {

    @Autowired
    private HistoriqueService historiqueService;

    @GetMapping
    public ResponseEntity<List<HistoriqueDTO>> findAll() {
        return ResponseEntity.ok(historiqueService.findAll());
    }

    @GetMapping("/email/{email}")
    public ResponseEntity<List<HistoriqueDTO>> findByEmail(@PathVariable String email) {
        return ResponseEntity.ok(historiqueService.findByEmail(email));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        historiqueService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

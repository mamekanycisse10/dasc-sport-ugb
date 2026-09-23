package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.dto.MessageDTO;
import com.salle.backend_salle_sport.entity.Utilisateur;
import com.salle.backend_salle_sport.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    @Autowired
    private MessageService messageService;

    @GetMapping
    public ResponseEntity<List<MessageDTO>> findAll() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(messageService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MessageDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(messageService.findById(id));
    }

    @PostMapping("/public")
    public ResponseEntity<MessageDTO> createPublic(@RequestBody MessageDTO dto) {
        MessageDTO created = messageService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping
    public ResponseEntity<MessageDTO> create(
            @RequestBody MessageDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        // Sécurité défensive : l'admin ne doit jamais envoyer via cet endpoint étudiant
        if (userDetails != null && userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (userDetails instanceof Utilisateur u) {
            dto.setEmailConnecte(u.getEmail());
            dto.setUtilisateurId(u.getId());
        } else if (userDetails != null) {
            dto.setEmailConnecte(userDetails.getUsername());
        }
        MessageDTO created = messageService.createForEtudiant(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}/repondre")
    public ResponseEntity<MessageDTO> repondre(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String reponse = body.get("reponse");
        return ResponseEntity.ok(messageService.repondre(id, reponse));
    }

    @PatchMapping("/{id}/lu")
    public ResponseEntity<MessageDTO> markAsLu(@PathVariable Long id) {
        return ResponseEntity.ok(messageService.markAsLu(id));
    }

    @PatchMapping("/{id}/lu-etudiant")
    public ResponseEntity<MessageDTO> markAsLuParEtudiant(@PathVariable Long id) {
        return ResponseEntity.ok(messageService.markAsLuParEtudiant(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        messageService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/count/non-lus")
    public ResponseEntity<Long> countNonLus() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(messageService.countNonLus());
    }

    @GetMapping("/mes-messages")
    public ResponseEntity<List<MessageDTO>> mesMessages(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        Long utilisateurId = (userDetails instanceof Utilisateur u) ? u.getId() : null;
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(messageService.findByUtilisateur(userDetails.getUsername(), utilisateurId));
    }
}

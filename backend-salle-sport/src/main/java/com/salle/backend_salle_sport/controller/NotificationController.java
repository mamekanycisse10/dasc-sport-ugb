package com.salle.backend_salle_sport.controller;

import com.salle.backend_salle_sport.entity.Historique;
import com.salle.backend_salle_sport.entity.Message;
import com.salle.backend_salle_sport.repository.HistoriqueRepository;
import com.salle.backend_salle_sport.repository.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private HistoriqueRepository historiqueRepository;

    @Autowired
    private MessageRepository messageRepository;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getNotifications() {
        List<Map<String, Object>> notifications = new ArrayList<>();

        // Derniers événements historique (10 derniers)
        List<Historique> historiques = historiqueRepository.findAll(
            PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "dateAction"))
        ).getContent();

        for (Historique h : historiques) {
            Map<String, Object> notif = new HashMap<>();
            notif.put("id", h.getId());
            notif.put("type", h.getAction());
            notif.put("message", buildMessage(h));
            notif.put("date", h.getDateAction());
            notif.put("lu", h.getLu() != null && h.getLu());
            notifications.add(notif);
        }

        // Messages non lus (l'état "lu" ici suit directement Message.lu)
        List<Message> messagesNonLus = messageRepository.findByLu(false);
        for (Message m : messagesNonLus) {
            Map<String, Object> notif = new HashMap<>();
            notif.put("id", "msg-" + m.getId());
            notif.put("type", "MESSAGE");
            notif.put("message", "Nouveau message de " + (m.getNomExpediteur() != null ? m.getNomExpediteur() : m.getEmailExpediteur()) + " : " + m.getSujet());
            notif.put("date", m.getDateEnvoi());
            notif.put("lu", false);
            notifications.add(notif);
        }

        // Trier par date décroissante et limiter à 15
        notifications.sort((a, b) -> {
            if (a.get("date") == null) return 1;
            if (b.get("date") == null) return -1;
            return b.get("date").toString().compareTo(a.get("date").toString());
        });

        return ResponseEntity.ok(notifications.subList(0, Math.min(15, notifications.size())));
    }

    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> count() {
        long historiqueNonLu = historiqueRepository.countByLuFalse();
        long messagesNonLus = messageRepository.countByLu(false);
        Map<String, Long> result = new HashMap<>();
        result.put("total", historiqueNonLu + messagesNonLus);
        return ResponseEntity.ok(result);
    }

    @PatchMapping("/{id}/lu")
    public ResponseEntity<Void> markAsLu(@PathVariable String id) {
        if (id.startsWith("msg-")) {
            Long messageId = Long.parseLong(id.substring(4));
            messageRepository.findById(messageId).ifPresent(m -> {
                m.setLu(true);
                messageRepository.save(m);
            });
        } else {
            Long historiqueId = Long.parseLong(id);
            historiqueRepository.findById(historiqueId).ifPresent(h -> {
                h.setLu(true);
                historiqueRepository.save(h);
            });
        }
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/lu-all")
    public ResponseEntity<Void> markAllAsLu() {
        List<Historique> nonLus = historiqueRepository.findByLuFalse();
        nonLus.forEach(h -> h.setLu(true));
        historiqueRepository.saveAll(nonLus);

        List<Message> messagesNonLus = messageRepository.findByLu(false);
        messagesNonLus.forEach(m -> m.setLu(true));
        messageRepository.saveAll(messagesNonLus);

        return ResponseEntity.noContent().build();
    }

    private String buildMessage(Historique h) {
        String action = h.getAction();
        String entite = h.getEntite();
        String email = h.getUtilisateurEmail() != null ? h.getUtilisateurEmail() : "Inconnu";

        if ("CONNEXION".equals(action)) return "Connexion de " + email;
        if ("CREATION".equals(action) && "ETUDIANT".equals(entite)) return "Nouvel étudiant inscrit : " + email;
        if ("CREATION".equals(action)) return "Création : " + entite + " par " + email;
        if ("MODIFICATION".equals(action)) return "Modification : " + entite + " par " + email;
        if ("SUPPRESSION".equals(action)) return "Suppression : " + entite + " par " + email;
        return (h.getDetails() != null ? h.getDetails() : action + " - " + entite);
    }
}

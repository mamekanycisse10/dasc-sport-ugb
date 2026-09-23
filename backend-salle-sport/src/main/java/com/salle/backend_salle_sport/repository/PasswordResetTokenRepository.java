package com.salle.backend_salle_sport.repository;

import com.salle.backend_salle_sport.entity.PasswordResetToken;
import com.salle.backend_salle_sport.entity.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    @Modifying
    @Transactional
    @Query("UPDATE PasswordResetToken t SET t.used = true WHERE t.utilisateur = :utilisateur AND t.used = false")
    void invalidateAllForUser(Utilisateur utilisateur);
}

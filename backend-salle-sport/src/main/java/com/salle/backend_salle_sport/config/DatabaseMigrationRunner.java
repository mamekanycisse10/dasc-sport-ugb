package com.salle.backend_salle_sport.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseMigrationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseMigrationRunner.class);

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void migrate() {
        addColumnIfMissing("coachs",   "publie", "TINYINT(1) NOT NULL DEFAULT 1");
        addColumnIfMissing("activites","publie", "TINYINT(1) NOT NULL DEFAULT 1");
        patchNulls("coachs");
        patchNulls("activites");
    }

    private void addColumnIfMissing(String table, String column, String definition) {
        try {
            String check = "SELECT COUNT(*) FROM information_schema.COLUMNS " +
                           "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?";
            Integer count = jdbcTemplate.queryForObject(check, Integer.class, table, column);
            if (count == null || count == 0) {
                jdbcTemplate.execute("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition);
                log.info("Colonne '{}' ajoutée à la table '{}'.", column, table);
            }
        } catch (Exception e) {
            log.warn("Migration {}.{} ignorée : {}", table, column, e.getMessage());
        }
    }

    private void patchNulls(String table) {
        try {
            jdbcTemplate.execute("UPDATE " + table + " SET publie = 1 WHERE publie IS NULL");
        } catch (Exception e) {
            log.warn("Patch NULL sur {} ignoré : {}", table, e.getMessage());
        }
    }
}

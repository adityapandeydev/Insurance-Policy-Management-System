package com.insurance;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import javax.sql.DataSource;
import java.util.UUID;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(properties = {"spring.jpa.properties.hibernate.show_sql=false", "logging.level.org.hibernate.SQL=WARN", "logging.level.org.springframework.security=WARN"})
class MigrationIntegrationTest {
    @Autowired DataSource dataSource;
    @Test void completeMigrationChainBootstrapsAnEmptySchema() throws Exception {
        // A random, isolated schema in the configured project database. Never clean the application's public schema.
        String schema = "migration_test_" + UUID.randomUUID().toString().replace("-", "");
        try {
            var result = Flyway.configure().dataSource(dataSource).schemas(schema).defaultSchema(schema)
                .locations("classpath:db/migration").load().migrate();
            assertThat(result.success).isTrue();
            try (var connection = dataSource.getConnection(); var statement = connection.createStatement();
                 var rows = statement.executeQuery("SELECT COUNT(*) FROM \"" + schema + "\".users")) {
                rows.next(); assertThat(rows.getInt(1)).isGreaterThan(0);
            }
        } finally {
            try (var connection = dataSource.getConnection(); var statement = connection.createStatement()) {
                statement.execute("DROP SCHEMA IF EXISTS \"" + schema + "\" CASCADE");
            }
        }
    }
}

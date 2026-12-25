package com.mycompany.myapp.config;

import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;

/**
 * Kết nối DB ScadaMappingInfo (Kiểm tra Barcode: ProductionOrderInfo,
 * ProductionOrderScanHistory, ProductionOrderUpdateHistory).
 */
@Configuration
@ConditionalOnProperty(
    prefix = "partner8",
    name = "enabled",
    havingValue = "true",
    matchIfMissing = false
)
public class Partner8DatabaseConfiguration {

    @Bean
    @ConfigurationProperties("partner8.datasource")
    public DataSourceProperties partner8DataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @ConfigurationProperties("partner8.datasource")
    public DataSource partner8DataSource() {
        return partner8DataSourceProperties()
            .initializeDataSourceBuilder()
            .build();
    }

    @Bean(name = "partner8JdbcTemplate")
    public JdbcTemplate partner8JdbcTemplate(
        @Qualifier("partner8DataSource") DataSource partner8DataSource
    ) {
        return new JdbcTemplate(partner8DataSource);
    }

    @Bean(name = "partner8TransactionManager")
    public DataSourceTransactionManager partner8TransactionManager(
        @Qualifier("partner8DataSource") DataSource partner8DataSource
    ) {
        return new DataSourceTransactionManager(partner8DataSource);
    }
}

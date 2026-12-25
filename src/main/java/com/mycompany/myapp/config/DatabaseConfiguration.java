package com.mycompany.myapp.config;

import javax.persistence.EntityManagerFactory;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.orm.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Primary;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import tech.jhipster.config.JHipsterConstants;

@Configuration
@EnableJpaRepositories(
    basePackages = {
        "com.mycompany.myapp.repository", "com.mycompany.renderQr.repository",
    },
    excludeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {
            com.mycompany.myapp.repository.partner3
                .Partner3PalletInforDetailRepository.class,
            com.mycompany.myapp.repository.partner3
                .Partner3SerialBoxPalletMappingRepository.class,
            com.mycompany.myapp.repository.partner3
                .Partner3WarehouseStampInfoDetailRepository.class,
            com.mycompany.myapp.repository.partner5
                .ImportVendorTemTransactionsRepository.class,
            com.mycompany.myapp.repository.partner5.PoDetailRepository.class,
            com.mycompany.myapp.repository.partner5
                .VendorTemDetailRepository.class,
            com.mycompany.myapp.repository.partner5
                .TemIdentificationScenarioRepository.class,
            com.mycompany.myapp.repository.partner5
                .RdMaterialAttributesRepository.class,
            com.mycompany.myapp.repository.partner5.PoImportTemRepository.class,
            com.mycompany.myapp.repository.PalletMngtRepository.class,
            com.mycompany.myapp.repository.PalletBoxMappingRepository.class,
            com.mycompany.myapp.repository.DeliveryNotificationRepository.class,
            com.mycompany.myapp.repository.SapPor1R1Repository.class,
            com.mycompany.myapp.repository.VendorLabelInfoRepository.class,
            com.mycompany.myapp.repository.ApprovalGroupRepository.class,
            com.mycompany.myapp.repository.ApprovalGroupMemberRepository.class,
            com.mycompany.myapp.repository.ApprovalScenarioRepository.class,
            com.mycompany.myapp.repository.ApprovalScenarioAreaRepository.class,
            com.mycompany.myapp.repository.ApprovalScenarioStepRepository.class,
            com.mycompany.myapp.repository.MaterialRequisitionRepository.class,
            com.mycompany.myapp.repository
                .MaterialRequisitionItemRepository.class,
            com.mycompany.myapp.repository
                .MaterialRequisitionDetailRepository.class,
            com.mycompany.myapp.repository.WhtsMrRepository.class,
            com.mycompany.myapp.repository
                .OwtqWarehouseTransferSessionRepository.class,
            com.mycompany.myapp.repository
                .WarehouseTransferDetailRepository.class,
            com.mycompany.myapp.repository
                .WarehouseTransferSessionRepository.class,
        }
    )
)
@EntityScan({ "com.mycompany.myapp.domain", "com.mycompany.renderQr.domain" })
@EnableJpaAuditing(auditorAwareRef = "springSecurityAuditorAware")
@EnableTransactionManagement
public class DatabaseConfiguration {

    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSourceProperties defaultDataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSource defaultDataSource() {
        return defaultDataSourceProperties()
            .initializeDataSourceBuilder()
            .build();
    }

    @Bean(name = "entityManagerFactory")
    @Primary
    public LocalContainerEntityManagerFactoryBean customerEntityManagerFactory(
        EntityManagerFactoryBuilder builder
    ) {
        return builder
            .dataSource(defaultDataSource())
            .packages(
                "com.mycompany.myapp.domain",
                "com.mycompany.renderQr.domain"
            ) // Adjust package as needed
            .persistenceUnit("default")
            .build();
    }

    @Bean(name = "jdbcTemplate")
    @Primary
    public JdbcTemplate jdbcTemplate(
        @Qualifier("defaultDataSource") DataSource defaultDataSource
    ) {
        return new JdbcTemplate(defaultDataSource);
    }

    @Bean(name = "transactionManager")
    @Primary
    public JpaTransactionManager db2TransactionManager(
        @Qualifier("entityManagerFactory") final EntityManagerFactory emf
    ) {
        JpaTransactionManager transactionManager = new JpaTransactionManager();
        transactionManager.setEntityManagerFactory(emf);
        return transactionManager;
    }
}

package com.mycompany.myapp.config;

import java.util.Properties;
import javax.persistence.EntityManagerFactory;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.orm.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.FilterType;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableTransactionManagement
@EntityScan(basePackages = "com.mycompany.myapp.domain")
@EnableJpaRepositories(
    transactionManagerRef = "partner5TransactionManager",
    entityManagerFactoryRef = "partner5EntityManagerFactory",
    basePackages = "com.mycompany.myapp.repository",
    includeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {
            com.mycompany.myapp.repository.ScanPalletRepository.class,
            com.mycompany.myapp.repository.SplitInventoryRepository.class,
            com.mycompany.myapp.repository.PalletMngtRepository.class,
            com.mycompany.myapp.repository.PalletBoxMappingRepository.class,
            com.mycompany.myapp.repository.DeliveryNotificationRepository.class,
            com.mycompany.myapp.repository.SapPor1R1Repository.class,
            com.mycompany.myapp.repository.VendorLabelInfoRepository.class,
            com.mycompany.myapp.repository
                .OwtqWarehouseTransferSessionRepository.class,
            com.mycompany.myapp.repository
                .WarehouseTransferDetailRepository.class,
            com.mycompany.myapp.repository
                .WarehouseTransferSessionRepository.class,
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
        }
    )
)
public class Partner5DatabaseConfiguration {

    @Bean
    @ConfigurationProperties("partner5.datasource")
    public DataSourceProperties partner5DataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @ConfigurationProperties("partner5.datasource")
    public DataSource partner5DataSource() {
        return partner5DataSourceProperties()
            .initializeDataSourceBuilder()
            .build();
    }

    @Bean(name = "partner5EntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean partner5EntityManagerFactory(
        EntityManagerFactoryBuilder builder
    ) {
        Properties properties = new Properties();
        properties.setProperty(
            "hibernate.dialect",
            "org.hibernate.dialect.PostgreSQLDialect"
        );
        properties.setProperty(
            "hibernate.physical_naming_strategy",
            "org.springframework.boot.orm.jpa.hibernate.SpringPhysicalNamingStrategy"
        );
        properties.setProperty(
            "hibernate.implicit_naming_strategy",
            "org.springframework.boot.orm.jpa.hibernate.SpringImplicitNamingStrategy"
        );
        properties.setProperty("hibernate.jdbc.batch_size", "25");
        properties.setProperty("hibernate.order_inserts", "true");
        properties.setProperty("hibernate.order_updates", "true");
        properties.setProperty("hibernate.jdbc.fetch_size", "150");

        LocalContainerEntityManagerFactoryBean emf = builder
            .dataSource(partner5DataSource())
            .packages("com.mycompany.myapp.domain")
            .persistenceUnit("partner5")
            .build();
        emf.setJpaProperties(properties);
        return emf;
    }

    @Bean(name = "partner5TransactionManager")
    public JpaTransactionManager partner5TransactionManager(
        @Qualifier(
            "partner5EntityManagerFactory"
        ) final EntityManagerFactory emf
    ) {
        JpaTransactionManager transactionManager = new JpaTransactionManager();
        transactionManager.setEntityManagerFactory(emf);
        return transactionManager;
    }
}

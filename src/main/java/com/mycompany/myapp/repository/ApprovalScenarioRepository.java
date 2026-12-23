package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalScenario;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalScenario entity.
 */
@SuppressWarnings("unused")
@Repository
public interface ApprovalScenarioRepository
    extends JpaRepository<ApprovalScenario, Long> {}

package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalGroup;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalGroup entity.
 */
@SuppressWarnings("unused")
@Repository
public interface ApprovalGroupRepository
    extends JpaRepository<ApprovalGroup, Long> {}

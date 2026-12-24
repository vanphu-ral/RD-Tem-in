package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalGroup;
import javax.persistence.QueryHint;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalGroup entity.
 */
@SuppressWarnings("unused")
@Repository
public interface ApprovalGroupRepository
    extends JpaRepository<ApprovalGroup, Long> {
    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    boolean existsByName(String name);

    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    boolean existsByNameAndIdNot(String name, Long id);
}

package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.WhtsMr;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the WhtsMr entity.
 */
@Repository
public interface WhtsMrRepository extends JpaRepository<WhtsMr, Long> {
    List<WhtsMr> findByWarehouseTransferSessionIdOrderByIdAsc(Long sessionId);

    List<WhtsMr> findByWarehouseTransferSessionIdInOrderByIdAsc(
        Collection<Long> sessionIds
    );

    boolean existsByWarehouseTransferSessionIdAndMaterialRequisitionId(
        Long sessionId,
        Long materialRequisitionId
    );
}

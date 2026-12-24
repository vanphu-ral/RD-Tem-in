package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.MaterialRequisitionItem;
import java.util.List;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the MaterialRequisitionItem entity.
 */
@SuppressWarnings("unused")
@Repository
public interface MaterialRequisitionItemRepository
    extends JpaRepository<MaterialRequisitionItem, Long> {
    List<MaterialRequisitionItem> findByMaterialRequisitionIdOrderByIdAsc(
        Long materialRequisitionId
    );
}

package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.MaterialRequisitionDetail;
import java.util.Collection;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the MaterialRequisitionDetail entity.
 */
@SuppressWarnings("unused")
@Repository
public interface MaterialRequisitionDetailRepository
    extends JpaRepository<MaterialRequisitionDetail, Long> {
    boolean existsByMaterialRequisitionItemIdIn(Collection<Long> itemIds);
}

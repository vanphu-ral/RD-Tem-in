package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.MaterialRequisitionItem;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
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

    /** SL yeu cau theo phieu + ma vat tu: [materialRequisitionId, itemCode, tong SL]. */
    @Query(
        "select i.materialRequisition.id, i.itemCode, sum(i.quantity)" +
        " from MaterialRequisitionItem i where i.materialRequisition.id in :ids" +
        " group by i.materialRequisition.id, i.itemCode"
    )
    List<Object[]> sumQuantityByItemCode(@Param("ids") Collection<Long> ids);
}

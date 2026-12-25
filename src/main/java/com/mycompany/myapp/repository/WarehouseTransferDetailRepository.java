package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.WarehouseTransferDetail;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the WarehouseTransferDetail entity.
 */
@SuppressWarnings("unused")
@Repository
public interface WarehouseTransferDetailRepository
    extends JpaRepository<WarehouseTransferDetail, Long> {
    List<WarehouseTransferDetail> findByReelIdInAndWarehouseTransferSession_Id(
        Collection<String> reelIds,
        Long sessionId
    );

    long countByMaterialRequisitionId(Long materialRequisitionId);

    @Query(
        "SELECT SUM(w.initialQuantity) FROM WarehouseTransferDetail w WHERE w.materialRequisitionId = :materialRequisitionId"
    )
    Long sumInitialQuantityByMaterialRequisitionId(
        @Param("materialRequisitionId") Long materialRequisitionId
    );

    boolean existsByMaterialRequisitionItemIdIn(Collection<Long> itemIds);

    boolean existsByWarehouseTransferSession_IdAndMaterialRequisitionIdIn(
        Long sessionId,
        Collection<Long> materialRequisitionIds
    );
}

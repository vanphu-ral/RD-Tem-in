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

    /**
     * SL da xuat theo phieu + ma vat tu o cac phien chua xoa:
     * [materialRequisitionId, sapCode, tong SL, so dong]. Bo ma tach.
     */
    @Query(
        "select l.materialRequisitionId, d.sapCode, sum(coalesce(d.quantityOverride, 0)), count(d.id)" +
        " from WhtsMr l, WarehouseTransferDetail d join d.warehouseTransferSession s" +
        " where s.id = l.warehouseTransferSessionId and s.deletedAt is null" +
        " and l.materialRequisitionId in :ids" +
        " and (d.materialRequisitionId is null or d.materialRequisitionId = l.materialRequisitionId)" +
        " and (d.comments is null or d.comments not like 'SPLIT_FROM:%')" +
        " group by l.materialRequisitionId, d.sapCode"
    )
    List<Object[]> sumExportedBySapCode(@Param("ids") Collection<Long> ids);

    /** Cac dong da xuat cua phieu trong cac phien; bo ma tach. */
    @Query(
        "select d from WarehouseTransferDetail d" +
        " where d.warehouseTransferSession.id in :sessionIds" +
        " and (d.materialRequisitionId is null or d.materialRequisitionId = :materialRequisitionId)" +
        " and (d.comments is null or d.comments not like 'SPLIT_FROM:%')" +
        " order by d.id"
    )
    List<WarehouseTransferDetail> findExported(
        @Param("materialRequisitionId") Long materialRequisitionId,
        @Param("sessionIds") Collection<Long> sessionIds
    );
}

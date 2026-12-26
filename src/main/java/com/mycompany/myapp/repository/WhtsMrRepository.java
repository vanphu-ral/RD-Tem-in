package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.WhtsMr;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    /** So phien chua xoa cua tung phieu: [materialRequisitionId, so phien]. */
    @Query(
        "select l.materialRequisitionId, count(distinct s.id)" +
        " from WhtsMr l, WarehouseTransferSession s" +
        " where s.id = l.warehouseTransferSessionId and s.deletedAt is null" +
        " and l.materialRequisitionId in :ids group by l.materialRequisitionId"
    )
    List<Object[]> countActiveSessions(@Param("ids") Collection<Long> ids);
}

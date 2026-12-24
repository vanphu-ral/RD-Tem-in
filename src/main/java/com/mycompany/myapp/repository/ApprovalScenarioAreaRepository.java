package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import java.util.List;
import java.util.Optional;
import javax.persistence.QueryHint;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalScenarioArea entity.
 */
@Repository
public interface ApprovalScenarioAreaRepository
    extends JpaRepository<ApprovalScenarioArea, Long> {
    default Optional<ApprovalScenarioArea> findOneWithEagerRelationships(
        Long id
    ) {
        return this.findOneWithToOneRelationships(id);
    }

    default List<ApprovalScenarioArea> findAllWithEagerRelationships() {
        return this.findAllWithToOneRelationships();
    }

    default Page<ApprovalScenarioArea> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return this.findAllWithToOneRelationships(pageable);
    }

    @Query(
        value = "select approvalScenarioArea from ApprovalScenarioArea approvalScenarioArea left join fetch approvalScenarioArea.approvalScenario",
        countQuery = "select count(approvalScenarioArea) from ApprovalScenarioArea approvalScenarioArea"
    )
    Page<ApprovalScenarioArea> findAllWithToOneRelationships(Pageable pageable);

    @Query(
        "select approvalScenarioArea from ApprovalScenarioArea approvalScenarioArea left join fetch approvalScenarioArea.approvalScenario"
    )
    List<ApprovalScenarioArea> findAllWithToOneRelationships();

    @Query(
        "select approvalScenarioArea from ApprovalScenarioArea approvalScenarioArea left join fetch approvalScenarioArea.approvalScenario where approvalScenarioArea.id =:id"
    )
    Optional<ApprovalScenarioArea> findOneWithToOneRelationships(
        @Param("id") Long id
    );

    List<ApprovalScenarioArea> findByApprovalScenarioId(
        Long approvalScenarioId
    );

    /** Kho (areaId + applyAs) da duoc gan cho mot ban ghi khac (bo qua ban ghi id). */
    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    Optional<ApprovalScenarioArea> findFirstByAreaIdAndApplyAsAndIdNot(
        Long areaId,
        ApprovalApplyAs applyAs,
        Long id
    );

    /** Kho (areaId + applyAs) da thuoc mot kich ban khac. */
    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    Optional<
        ApprovalScenarioArea
    > findFirstByAreaIdAndApplyAsAndApprovalScenarioIdNot(
        Long areaId,
        ApprovalApplyAs applyAs,
        Long approvalScenarioId
    );
}

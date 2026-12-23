package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalScenarioStep;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalScenarioStep entity.
 */
@Repository
public interface ApprovalScenarioStepRepository
    extends JpaRepository<ApprovalScenarioStep, Long> {
    default Optional<ApprovalScenarioStep> findOneWithEagerRelationships(
        Long id
    ) {
        return this.findOneWithToOneRelationships(id);
    }

    default List<ApprovalScenarioStep> findAllWithEagerRelationships() {
        return this.findAllWithToOneRelationships();
    }

    default Page<ApprovalScenarioStep> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return this.findAllWithToOneRelationships(pageable);
    }

    @Query(
        value = "select approvalScenarioStep from ApprovalScenarioStep approvalScenarioStep left join fetch approvalScenarioStep.approvalGroup left join fetch approvalScenarioStep.approvalScenarioArea",
        countQuery = "select count(approvalScenarioStep) from ApprovalScenarioStep approvalScenarioStep"
    )
    Page<ApprovalScenarioStep> findAllWithToOneRelationships(Pageable pageable);

    @Query(
        "select approvalScenarioStep from ApprovalScenarioStep approvalScenarioStep left join fetch approvalScenarioStep.approvalGroup left join fetch approvalScenarioStep.approvalScenarioArea"
    )
    List<ApprovalScenarioStep> findAllWithToOneRelationships();

    @Query(
        "select approvalScenarioStep from ApprovalScenarioStep approvalScenarioStep left join fetch approvalScenarioStep.approvalGroup left join fetch approvalScenarioStep.approvalScenarioArea where approvalScenarioStep.id =:id"
    )
    Optional<ApprovalScenarioStep> findOneWithToOneRelationships(
        @Param("id") Long id
    );
}

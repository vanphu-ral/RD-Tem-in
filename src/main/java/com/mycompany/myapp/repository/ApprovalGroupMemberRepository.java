package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.ApprovalGroupMember;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import javax.persistence.QueryHint;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the ApprovalGroupMember entity.
 */
@Repository
public interface ApprovalGroupMemberRepository
    extends JpaRepository<ApprovalGroupMember, Long> {
    default Optional<ApprovalGroupMember> findOneWithEagerRelationships(
        Long id
    ) {
        return this.findOneWithToOneRelationships(id);
    }

    default List<ApprovalGroupMember> findAllWithEagerRelationships() {
        return this.findAllWithToOneRelationships();
    }

    default Page<ApprovalGroupMember> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return this.findAllWithToOneRelationships(pageable);
    }

    @Query(
        value = "select approvalGroupMember from ApprovalGroupMember approvalGroupMember left join fetch approvalGroupMember.approvalGroup",
        countQuery = "select count(approvalGroupMember) from ApprovalGroupMember approvalGroupMember"
    )
    Page<ApprovalGroupMember> findAllWithToOneRelationships(Pageable pageable);

    @Query(
        "select approvalGroupMember from ApprovalGroupMember approvalGroupMember left join fetch approvalGroupMember.approvalGroup"
    )
    List<ApprovalGroupMember> findAllWithToOneRelationships();

    @Query(
        "select approvalGroupMember from ApprovalGroupMember approvalGroupMember left join fetch approvalGroupMember.approvalGroup where approvalGroupMember.id =:id"
    )
    Optional<ApprovalGroupMember> findOneWithToOneRelationships(
        @Param("id") Long id
    );

    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    boolean existsByApprovalGroupIdAndUserId(
        Long approvalGroupId,
        String userId
    );

    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    boolean existsByApprovalGroupIdAndUserIdAndIdNot(
        Long approvalGroupId,
        String userId,
        Long id
    );

    @QueryHints(@QueryHint(name = "org.hibernate.flushMode", value = "COMMIT"))
    List<ApprovalGroupMember> findByApprovalGroupIdIn(
        Collection<Long> approvalGroupIds
    );
}

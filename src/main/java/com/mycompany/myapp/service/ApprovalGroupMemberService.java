package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.ApprovalGroupMember}.
 */
public interface ApprovalGroupMemberService {
    /**
     * Save a approvalGroupMember.
     *
     * @param approvalGroupMemberDTO the entity to save.
     * @return the persisted entity.
     */
    ApprovalGroupMemberDTO save(ApprovalGroupMemberDTO approvalGroupMemberDTO);

    /**
     * Updates a approvalGroupMember.
     *
     * @param approvalGroupMemberDTO the entity to update.
     * @return the persisted entity.
     */
    ApprovalGroupMemberDTO update(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    );

    /**
     * Partially updates a approvalGroupMember.
     *
     * @param approvalGroupMemberDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<ApprovalGroupMemberDTO> partialUpdate(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    );

    /**
     * Get all the approvalGroupMembers.
     *
     * @return the list of entities.
     */
    List<ApprovalGroupMemberDTO> findAll();

    /**
     * Get all the approvalGroupMembers with eager load of many-to-many relationships.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<ApprovalGroupMemberDTO> findAllWithEagerRelationships(
        Pageable pageable
    );

    /**
     * Get the "id" approvalGroupMember.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<ApprovalGroupMemberDTO> findOne(Long id);

    /**
     * Delete the "id" approvalGroupMember.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.ApprovalGroup}.
 */
public interface ApprovalGroupService {
    /**
     * Save a approvalGroup.
     *
     * @param approvalGroupDTO the entity to save.
     * @return the persisted entity.
     */
    ApprovalGroupDTO save(ApprovalGroupDTO approvalGroupDTO);

    /**
     * Updates a approvalGroup.
     *
     * @param approvalGroupDTO the entity to update.
     * @return the persisted entity.
     */
    ApprovalGroupDTO update(ApprovalGroupDTO approvalGroupDTO);

    /**
     * Partially updates a approvalGroup.
     *
     * @param approvalGroupDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<ApprovalGroupDTO> partialUpdate(ApprovalGroupDTO approvalGroupDTO);

    /**
     * Get all the approvalGroups.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<ApprovalGroupDTO> findAll(Pageable pageable);

    /**
     * Get the "id" approvalGroup.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<ApprovalGroupDTO> findOne(Long id);

    /**
     * Delete the "id" approvalGroup.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

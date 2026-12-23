package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.ApprovalScenarioAreaDTO;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.ApprovalScenarioArea}.
 */
public interface ApprovalScenarioAreaService {
    /**
     * Save a approvalScenarioArea.
     *
     * @param approvalScenarioAreaDTO the entity to save.
     * @return the persisted entity.
     */
    ApprovalScenarioAreaDTO save(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    );

    /**
     * Updates a approvalScenarioArea.
     *
     * @param approvalScenarioAreaDTO the entity to update.
     * @return the persisted entity.
     */
    ApprovalScenarioAreaDTO update(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    );

    /**
     * Partially updates a approvalScenarioArea.
     *
     * @param approvalScenarioAreaDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<ApprovalScenarioAreaDTO> partialUpdate(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    );

    /**
     * Get all the approvalScenarioAreas.
     *
     * @return the list of entities.
     */
    List<ApprovalScenarioAreaDTO> findAll();

    /**
     * Get all the approvalScenarioAreas with eager load of many-to-many relationships.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<ApprovalScenarioAreaDTO> findAllWithEagerRelationships(
        Pageable pageable
    );

    /**
     * Get the "id" approvalScenarioArea.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<ApprovalScenarioAreaDTO> findOne(Long id);

    /**
     * Delete the "id" approvalScenarioArea.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

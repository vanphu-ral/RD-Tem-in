package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.ApprovalScenarioStepDTO;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.ApprovalScenarioStep}.
 */
public interface ApprovalScenarioStepService {
    /**
     * Save a approvalScenarioStep.
     *
     * @param approvalScenarioStepDTO the entity to save.
     * @return the persisted entity.
     */
    ApprovalScenarioStepDTO save(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    );

    /**
     * Updates a approvalScenarioStep.
     *
     * @param approvalScenarioStepDTO the entity to update.
     * @return the persisted entity.
     */
    ApprovalScenarioStepDTO update(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    );

    /**
     * Partially updates a approvalScenarioStep.
     *
     * @param approvalScenarioStepDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<ApprovalScenarioStepDTO> partialUpdate(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    );

    /**
     * Get all the approvalScenarioSteps.
     *
     * @return the list of entities.
     */
    List<ApprovalScenarioStepDTO> findAll();

    /**
     * Get all the approvalScenarioSteps with eager load of many-to-many relationships.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<ApprovalScenarioStepDTO> findAllWithEagerRelationships(
        Pageable pageable
    );

    /**
     * Get the "id" approvalScenarioStep.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<ApprovalScenarioStepDTO> findOne(Long id);

    /**
     * Delete the "id" approvalScenarioStep.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

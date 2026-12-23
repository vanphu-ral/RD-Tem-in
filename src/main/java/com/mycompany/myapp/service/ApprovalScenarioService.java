package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.ApprovalScenario}.
 */
public interface ApprovalScenarioService {
    /**
     * Save a approvalScenario.
     *
     * @param approvalScenarioDTO the entity to save.
     * @return the persisted entity.
     */
    ApprovalScenarioDTO save(ApprovalScenarioDTO approvalScenarioDTO);

    /**
     * Updates a approvalScenario.
     *
     * @param approvalScenarioDTO the entity to update.
     * @return the persisted entity.
     */
    ApprovalScenarioDTO update(ApprovalScenarioDTO approvalScenarioDTO);

    /**
     * Partially updates a approvalScenario.
     *
     * @param approvalScenarioDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<ApprovalScenarioDTO> partialUpdate(
        ApprovalScenarioDTO approvalScenarioDTO
    );

    /**
     * Get all the approvalScenarios.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<ApprovalScenarioDTO> findAll(Pageable pageable);

    /**
     * Get the "id" approvalScenario.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<ApprovalScenarioDTO> findOne(Long id);

    /**
     * Delete the "id" approvalScenario.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

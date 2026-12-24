package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import java.util.Optional;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.MaterialRequisition}.
 */
public interface MaterialRequisitionService {
    /**
     * Save a materialRequisition.
     *
     * @param materialRequisitionDTO the entity to save.
     * @return the persisted entity.
     */
    MaterialRequisitionDTO save(MaterialRequisitionDTO materialRequisitionDTO);

    /**
     * Updates a materialRequisition.
     *
     * @param materialRequisitionDTO the entity to update.
     * @return the persisted entity.
     */
    MaterialRequisitionDTO update(
        MaterialRequisitionDTO materialRequisitionDTO
    );

    /**
     * Partially updates a materialRequisition.
     *
     * @param materialRequisitionDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<MaterialRequisitionDTO> partialUpdate(
        MaterialRequisitionDTO materialRequisitionDTO
    );

    /**
     * Get the "id" materialRequisition.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<MaterialRequisitionDTO> findOne(Long id);

    /**
     * Delete the "id" materialRequisition.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

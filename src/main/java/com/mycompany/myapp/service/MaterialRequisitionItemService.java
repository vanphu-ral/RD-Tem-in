package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link com.mycompany.myapp.domain.MaterialRequisitionItem}.
 */
public interface MaterialRequisitionItemService {
    /**
     * Save a materialRequisitionItem.
     *
     * @param materialRequisitionItemDTO the entity to save.
     * @return the persisted entity.
     */
    MaterialRequisitionItemDTO save(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    );

    /**
     * Updates a materialRequisitionItem.
     *
     * @param materialRequisitionItemDTO the entity to update.
     * @return the persisted entity.
     */
    MaterialRequisitionItemDTO update(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    );

    /**
     * Partially updates a materialRequisitionItem.
     *
     * @param materialRequisitionItemDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<MaterialRequisitionItemDTO> partialUpdate(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    );

    /**
     * Get all the materialRequisitionItems.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<MaterialRequisitionItemDTO> findAll(Pageable pageable);

    /**
     * Get the "id" materialRequisitionItem.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<MaterialRequisitionItemDTO> findOne(Long id);

    /**
     * Delete the "id" materialRequisitionItem.
     *
     * @param id the id of the entity.
     */
    void delete(Long id);
}

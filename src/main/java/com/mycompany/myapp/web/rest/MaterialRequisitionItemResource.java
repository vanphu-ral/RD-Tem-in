package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.service.MaterialRequisitionItemService;
import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import javax.validation.Valid;
import javax.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tech.jhipster.web.util.HeaderUtil;
import tech.jhipster.web.util.PaginationUtil;
import tech.jhipster.web.util.ResponseUtil;

/**
 * REST controller for managing {@link com.mycompany.myapp.domain.MaterialRequisitionItem}.
 */
@RestController
@RequestMapping("/api/material-requisition-items")
public class MaterialRequisitionItemResource {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionItemResource.class
    );

    private static final String ENTITY_NAME = "materialRequisitionItem";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final MaterialRequisitionItemService materialRequisitionItemService;

    private final MaterialRequisitionItemRepository materialRequisitionItemRepository;

    public MaterialRequisitionItemResource(
        MaterialRequisitionItemService materialRequisitionItemService,
        MaterialRequisitionItemRepository materialRequisitionItemRepository
    ) {
        this.materialRequisitionItemService = materialRequisitionItemService;
        this.materialRequisitionItemRepository =
            materialRequisitionItemRepository;
    }

    /**
     * {@code POST  /material-requisition-items} : Create a new materialRequisitionItem.
     *
     * @param materialRequisitionItemDTO the materialRequisitionItemDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new materialRequisitionItemDTO, or with status {@code 400 (Bad Request)} if the materialRequisitionItem has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<
        MaterialRequisitionItemDTO
    > createMaterialRequisitionItem(
        @Valid @RequestBody MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to save MaterialRequisitionItem : {}",
            materialRequisitionItemDTO
        );
        if (materialRequisitionItemDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new materialRequisitionItem cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        materialRequisitionItemDTO = materialRequisitionItemService.save(
            materialRequisitionItemDTO
        );
        return ResponseEntity.created(
            new URI(
                "/api/material-requisition-items/" +
                materialRequisitionItemDTO.getId()
            )
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    materialRequisitionItemDTO.getId().toString()
                )
            )
            .body(materialRequisitionItemDTO);
    }

    /**
     * {@code PUT  /material-requisition-items/:id} : Updates an existing materialRequisitionItem.
     *
     * @param id the id of the materialRequisitionItemDTO to save.
     * @param materialRequisitionItemDTO the materialRequisitionItemDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated materialRequisitionItemDTO,
     * or with status {@code 400 (Bad Request)} if the materialRequisitionItemDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the materialRequisitionItemDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<
        MaterialRequisitionItemDTO
    > updateMaterialRequisitionItem(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update MaterialRequisitionItem : {}, {}",
            id,
            materialRequisitionItemDTO
        );
        if (materialRequisitionItemDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, materialRequisitionItemDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!materialRequisitionItemRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        materialRequisitionItemDTO = materialRequisitionItemService.update(
            materialRequisitionItemDTO
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    materialRequisitionItemDTO.getId().toString()
                )
            )
            .body(materialRequisitionItemDTO);
    }

    /**
     * {@code PATCH  /material-requisition-items/:id} : Partial updates given fields of an existing materialRequisitionItem, field will ignore if it is null
     *
     * @param id the id of the materialRequisitionItemDTO to save.
     * @param materialRequisitionItemDTO the materialRequisitionItemDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated materialRequisitionItemDTO,
     * or with status {@code 400 (Bad Request)} if the materialRequisitionItemDTO is not valid,
     * or with status {@code 404 (Not Found)} if the materialRequisitionItemDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the materialRequisitionItemDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<
        MaterialRequisitionItemDTO
    > partialUpdateMaterialRequisitionItem(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update MaterialRequisitionItem partially : {}, {}",
            id,
            materialRequisitionItemDTO
        );
        if (materialRequisitionItemDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, materialRequisitionItemDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!materialRequisitionItemRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<MaterialRequisitionItemDTO> result =
            materialRequisitionItemService.partialUpdate(
                materialRequisitionItemDTO
            );

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                materialRequisitionItemDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /material-requisition-items} : get all the materialRequisitionItems.
     *
     * @param pageable the pagination information.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of materialRequisitionItems in body.
     */
    @GetMapping("")
    public ResponseEntity<
        List<MaterialRequisitionItemDTO>
    > getAllMaterialRequisitionItems(
        @org.springdoc.api.annotations.ParameterObject Pageable pageable
    ) {
        log.debug("REST request to get a page of MaterialRequisitionItems");
        Page<MaterialRequisitionItemDTO> page =
            materialRequisitionItemService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(
            ServletUriComponentsBuilder.fromCurrentRequest(),
            page
        );
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    /**
     * {@code GET  /material-requisition-items/:id} : get the "id" materialRequisitionItem.
     *
     * @param id the id of the materialRequisitionItemDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the materialRequisitionItemDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<
        MaterialRequisitionItemDTO
    > getMaterialRequisitionItem(@PathVariable("id") Long id) {
        log.debug("REST request to get MaterialRequisitionItem : {}", id);
        Optional<MaterialRequisitionItemDTO> materialRequisitionItemDTO =
            materialRequisitionItemService.findOne(id);
        return ResponseUtil.wrapOrNotFound(materialRequisitionItemDTO);
    }

    /**
     * {@code DELETE  /material-requisition-items/:id} : delete the "id" materialRequisitionItem.
     *
     * @param id the id of the materialRequisitionItemDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMaterialRequisitionItem(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete MaterialRequisitionItem : {}", id);
        materialRequisitionItemService.delete(id);
        return ResponseEntity.noContent()
            .headers(
                HeaderUtil.createEntityDeletionAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    id.toString()
                )
            )
            .build();
    }
}

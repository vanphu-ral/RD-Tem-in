package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.MaterialRequisitionDetailRepository;
import com.mycompany.myapp.service.MaterialRequisitionDetailService;
import com.mycompany.myapp.service.dto.MaterialRequisitionDetailDTO;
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
 * REST controller for managing {@link com.mycompany.myapp.domain.MaterialRequisitionDetail}.
 */
@RestController
@RequestMapping("/api/material-requisition-details")
public class MaterialRequisitionDetailResource {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionDetailResource.class
    );

    private static final String ENTITY_NAME = "materialRequisitionDetail";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final MaterialRequisitionDetailService materialRequisitionDetailService;

    private final MaterialRequisitionDetailRepository materialRequisitionDetailRepository;

    public MaterialRequisitionDetailResource(
        MaterialRequisitionDetailService materialRequisitionDetailService,
        MaterialRequisitionDetailRepository materialRequisitionDetailRepository
    ) {
        this.materialRequisitionDetailService =
            materialRequisitionDetailService;
        this.materialRequisitionDetailRepository =
            materialRequisitionDetailRepository;
    }

    /**
     * {@code POST  /material-requisition-details} : Create a new materialRequisitionDetail.
     *
     * @param materialRequisitionDetailDTO the materialRequisitionDetailDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new materialRequisitionDetailDTO, or with status {@code 400 (Bad Request)} if the materialRequisitionDetail has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<
        MaterialRequisitionDetailDTO
    > createMaterialRequisitionDetail(
        @Valid @RequestBody MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to save MaterialRequisitionDetail : {}",
            materialRequisitionDetailDTO
        );
        if (materialRequisitionDetailDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new materialRequisitionDetail cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        materialRequisitionDetailDTO = materialRequisitionDetailService.save(
            materialRequisitionDetailDTO
        );
        return ResponseEntity.created(
            new URI(
                "/api/material-requisition-details/" +
                materialRequisitionDetailDTO.getId()
            )
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    materialRequisitionDetailDTO.getId().toString()
                )
            )
            .body(materialRequisitionDetailDTO);
    }

    /**
     * {@code PUT  /material-requisition-details/:id} : Updates an existing materialRequisitionDetail.
     *
     * @param id the id of the materialRequisitionDetailDTO to save.
     * @param materialRequisitionDetailDTO the materialRequisitionDetailDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated materialRequisitionDetailDTO,
     * or with status {@code 400 (Bad Request)} if the materialRequisitionDetailDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the materialRequisitionDetailDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<
        MaterialRequisitionDetailDTO
    > updateMaterialRequisitionDetail(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update MaterialRequisitionDetail : {}, {}",
            id,
            materialRequisitionDetailDTO
        );
        if (materialRequisitionDetailDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, materialRequisitionDetailDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!materialRequisitionDetailRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        materialRequisitionDetailDTO = materialRequisitionDetailService.update(
            materialRequisitionDetailDTO
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    materialRequisitionDetailDTO.getId().toString()
                )
            )
            .body(materialRequisitionDetailDTO);
    }

    /**
     * {@code PATCH  /material-requisition-details/:id} : Partial updates given fields of an existing materialRequisitionDetail, field will ignore if it is null
     *
     * @param id the id of the materialRequisitionDetailDTO to save.
     * @param materialRequisitionDetailDTO the materialRequisitionDetailDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated materialRequisitionDetailDTO,
     * or with status {@code 400 (Bad Request)} if the materialRequisitionDetailDTO is not valid,
     * or with status {@code 404 (Not Found)} if the materialRequisitionDetailDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the materialRequisitionDetailDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<
        MaterialRequisitionDetailDTO
    > partialUpdateMaterialRequisitionDetail(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update MaterialRequisitionDetail partially : {}, {}",
            id,
            materialRequisitionDetailDTO
        );
        if (materialRequisitionDetailDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, materialRequisitionDetailDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!materialRequisitionDetailRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<MaterialRequisitionDetailDTO> result =
            materialRequisitionDetailService.partialUpdate(
                materialRequisitionDetailDTO
            );

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                materialRequisitionDetailDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /material-requisition-details} : get all the materialRequisitionDetails.
     *
     * @param pageable the pagination information.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of materialRequisitionDetails in body.
     */
    @GetMapping("")
    public ResponseEntity<
        List<MaterialRequisitionDetailDTO>
    > getAllMaterialRequisitionDetails(
        @org.springdoc.api.annotations.ParameterObject Pageable pageable
    ) {
        log.debug("REST request to get a page of MaterialRequisitionDetails");
        Page<MaterialRequisitionDetailDTO> page =
            materialRequisitionDetailService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(
            ServletUriComponentsBuilder.fromCurrentRequest(),
            page
        );
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    /**
     * {@code GET  /material-requisition-details/:id} : get the "id" materialRequisitionDetail.
     *
     * @param id the id of the materialRequisitionDetailDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the materialRequisitionDetailDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<
        MaterialRequisitionDetailDTO
    > getMaterialRequisitionDetail(@PathVariable("id") Long id) {
        log.debug("REST request to get MaterialRequisitionDetail : {}", id);
        Optional<MaterialRequisitionDetailDTO> materialRequisitionDetailDTO =
            materialRequisitionDetailService.findOne(id);
        return ResponseUtil.wrapOrNotFound(materialRequisitionDetailDTO);
    }

    /**
     * {@code DELETE  /material-requisition-details/:id} : delete the "id" materialRequisitionDetail.
     *
     * @param id the id of the materialRequisitionDetailDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMaterialRequisitionDetail(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete MaterialRequisitionDetail : {}", id);
        materialRequisitionDetailService.delete(id);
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

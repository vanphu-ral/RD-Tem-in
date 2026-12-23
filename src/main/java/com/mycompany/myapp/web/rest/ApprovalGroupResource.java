package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.ApprovalGroupRepository;
import com.mycompany.myapp.service.ApprovalGroupService;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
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
 * REST controller for managing {@link com.mycompany.myapp.domain.ApprovalGroup}.
 */
@RestController
@RequestMapping("/api/approval-groups")
public class ApprovalGroupResource {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalGroupResource.class
    );

    private static final String ENTITY_NAME = "approvalGroup";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final ApprovalGroupService approvalGroupService;

    private final ApprovalGroupRepository approvalGroupRepository;

    public ApprovalGroupResource(
        ApprovalGroupService approvalGroupService,
        ApprovalGroupRepository approvalGroupRepository
    ) {
        this.approvalGroupService = approvalGroupService;
        this.approvalGroupRepository = approvalGroupRepository;
    }

    /**
     * {@code POST  /approval-groups} : Create a new approvalGroup.
     *
     * @param approvalGroupDTO the approvalGroupDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new approvalGroupDTO, or with status {@code 400 (Bad Request)} if the approvalGroup has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<ApprovalGroupDTO> createApprovalGroup(
        @Valid @RequestBody ApprovalGroupDTO approvalGroupDTO
    ) throws URISyntaxException {
        log.debug("REST request to save ApprovalGroup : {}", approvalGroupDTO);
        if (approvalGroupDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new approvalGroup cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        approvalGroupDTO = approvalGroupService.save(approvalGroupDTO);
        return ResponseEntity.created(
            new URI("/api/approval-groups/" + approvalGroupDTO.getId())
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalGroupDTO.getId().toString()
                )
            )
            .body(approvalGroupDTO);
    }

    /**
     * {@code PUT  /approval-groups/:id} : Updates an existing approvalGroup.
     *
     * @param id the id of the approvalGroupDTO to save.
     * @param approvalGroupDTO the approvalGroupDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalGroupDTO,
     * or with status {@code 400 (Bad Request)} if the approvalGroupDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the approvalGroupDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApprovalGroupDTO> updateApprovalGroup(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody ApprovalGroupDTO approvalGroupDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update ApprovalGroup : {}, {}",
            id,
            approvalGroupDTO
        );
        if (approvalGroupDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalGroupDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalGroupRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        approvalGroupDTO = approvalGroupService.update(approvalGroupDTO);
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalGroupDTO.getId().toString()
                )
            )
            .body(approvalGroupDTO);
    }

    /**
     * {@code PATCH  /approval-groups/:id} : Partial updates given fields of an existing approvalGroup, field will ignore if it is null
     *
     * @param id the id of the approvalGroupDTO to save.
     * @param approvalGroupDTO the approvalGroupDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalGroupDTO,
     * or with status {@code 400 (Bad Request)} if the approvalGroupDTO is not valid,
     * or with status {@code 404 (Not Found)} if the approvalGroupDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the approvalGroupDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<ApprovalGroupDTO> partialUpdateApprovalGroup(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody ApprovalGroupDTO approvalGroupDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update ApprovalGroup partially : {}, {}",
            id,
            approvalGroupDTO
        );
        if (approvalGroupDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalGroupDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalGroupRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<ApprovalGroupDTO> result = approvalGroupService.partialUpdate(
            approvalGroupDTO
        );

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                approvalGroupDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /approval-groups} : get all the approvalGroups.
     *
     * @param pageable the pagination information.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of approvalGroups in body.
     */
    @GetMapping("")
    public ResponseEntity<List<ApprovalGroupDTO>> getAllApprovalGroups(
        @org.springdoc.api.annotations.ParameterObject Pageable pageable
    ) {
        log.debug("REST request to get a page of ApprovalGroups");
        Page<ApprovalGroupDTO> page = approvalGroupService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(
            ServletUriComponentsBuilder.fromCurrentRequest(),
            page
        );
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    /**
     * {@code GET  /approval-groups/:id} : get the "id" approvalGroup.
     *
     * @param id the id of the approvalGroupDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the approvalGroupDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApprovalGroupDTO> getApprovalGroup(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to get ApprovalGroup : {}", id);
        Optional<ApprovalGroupDTO> approvalGroupDTO =
            approvalGroupService.findOne(id);
        return ResponseUtil.wrapOrNotFound(approvalGroupDTO);
    }

    /**
     * {@code DELETE  /approval-groups/:id} : delete the "id" approvalGroup.
     *
     * @param id the id of the approvalGroupDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApprovalGroup(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete ApprovalGroup : {}", id);
        approvalGroupService.delete(id);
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

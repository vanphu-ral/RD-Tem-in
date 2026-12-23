package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalScenarioStepService;
import com.mycompany.myapp.service.dto.ApprovalScenarioStepDTO;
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
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tech.jhipster.web.util.HeaderUtil;
import tech.jhipster.web.util.ResponseUtil;

/**
 * REST controller for managing {@link com.mycompany.myapp.domain.ApprovalScenarioStep}.
 */
@RestController
@RequestMapping("/api/approval-scenario-steps")
public class ApprovalScenarioStepResource {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioStepResource.class
    );

    private static final String ENTITY_NAME = "approvalScenarioStep";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final ApprovalScenarioStepService approvalScenarioStepService;

    private final ApprovalScenarioStepRepository approvalScenarioStepRepository;

    public ApprovalScenarioStepResource(
        ApprovalScenarioStepService approvalScenarioStepService,
        ApprovalScenarioStepRepository approvalScenarioStepRepository
    ) {
        this.approvalScenarioStepService = approvalScenarioStepService;
        this.approvalScenarioStepRepository = approvalScenarioStepRepository;
    }

    /**
     * {@code POST  /approval-scenario-steps} : Create a new approvalScenarioStep.
     *
     * @param approvalScenarioStepDTO the approvalScenarioStepDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new approvalScenarioStepDTO, or with status {@code 400 (Bad Request)} if the approvalScenarioStep has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<ApprovalScenarioStepDTO> createApprovalScenarioStep(
        @Valid @RequestBody ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to save ApprovalScenarioStep : {}",
            approvalScenarioStepDTO
        );
        if (approvalScenarioStepDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new approvalScenarioStep cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        approvalScenarioStepDTO = approvalScenarioStepService.save(
            approvalScenarioStepDTO
        );
        return ResponseEntity.created(
            new URI(
                "/api/approval-scenario-steps/" +
                approvalScenarioStepDTO.getId()
            )
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalScenarioStepDTO.getId().toString()
                )
            )
            .body(approvalScenarioStepDTO);
    }

    /**
     * {@code PUT  /approval-scenario-steps/:id} : Updates an existing approvalScenarioStep.
     *
     * @param id the id of the approvalScenarioStepDTO to save.
     * @param approvalScenarioStepDTO the approvalScenarioStepDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalScenarioStepDTO,
     * or with status {@code 400 (Bad Request)} if the approvalScenarioStepDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the approvalScenarioStepDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApprovalScenarioStepDTO> updateApprovalScenarioStep(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update ApprovalScenarioStep : {}, {}",
            id,
            approvalScenarioStepDTO
        );
        if (approvalScenarioStepDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalScenarioStepDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalScenarioStepRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        approvalScenarioStepDTO = approvalScenarioStepService.update(
            approvalScenarioStepDTO
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalScenarioStepDTO.getId().toString()
                )
            )
            .body(approvalScenarioStepDTO);
    }

    /**
     * {@code PATCH  /approval-scenario-steps/:id} : Partial updates given fields of an existing approvalScenarioStep, field will ignore if it is null
     *
     * @param id the id of the approvalScenarioStepDTO to save.
     * @param approvalScenarioStepDTO the approvalScenarioStepDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalScenarioStepDTO,
     * or with status {@code 400 (Bad Request)} if the approvalScenarioStepDTO is not valid,
     * or with status {@code 404 (Not Found)} if the approvalScenarioStepDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the approvalScenarioStepDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<
        ApprovalScenarioStepDTO
    > partialUpdateApprovalScenarioStep(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update ApprovalScenarioStep partially : {}, {}",
            id,
            approvalScenarioStepDTO
        );
        if (approvalScenarioStepDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalScenarioStepDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalScenarioStepRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<ApprovalScenarioStepDTO> result =
            approvalScenarioStepService.partialUpdate(approvalScenarioStepDTO);

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                approvalScenarioStepDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /approval-scenario-steps} : get all the approvalScenarioSteps.
     *
     * @param eagerload flag to eager load entities from relationships (This is applicable for many-to-many).
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of approvalScenarioSteps in body.
     */
    @GetMapping("")
    public List<ApprovalScenarioStepDTO> getAllApprovalScenarioSteps(
        @RequestParam(
            name = "eagerload",
            required = false,
            defaultValue = "true"
        ) boolean eagerload
    ) {
        log.debug("REST request to get all ApprovalScenarioSteps");
        return approvalScenarioStepService.findAll();
    }

    /**
     * {@code GET  /approval-scenario-steps/:id} : get the "id" approvalScenarioStep.
     *
     * @param id the id of the approvalScenarioStepDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the approvalScenarioStepDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApprovalScenarioStepDTO> getApprovalScenarioStep(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to get ApprovalScenarioStep : {}", id);
        Optional<ApprovalScenarioStepDTO> approvalScenarioStepDTO =
            approvalScenarioStepService.findOne(id);
        return ResponseUtil.wrapOrNotFound(approvalScenarioStepDTO);
    }

    /**
     * {@code DELETE  /approval-scenario-steps/:id} : delete the "id" approvalScenarioStep.
     *
     * @param id the id of the approvalScenarioStepDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApprovalScenarioStep(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete ApprovalScenarioStep : {}", id);
        approvalScenarioStepService.delete(id);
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

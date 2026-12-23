package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.service.ApprovalScenarioService;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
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
 * REST controller for managing {@link com.mycompany.myapp.domain.ApprovalScenario}.
 */
@RestController
@RequestMapping("/api/approval-scenarios")
public class ApprovalScenarioResource {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioResource.class
    );

    private static final String ENTITY_NAME = "approvalScenario";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final ApprovalScenarioService approvalScenarioService;

    private final ApprovalScenarioRepository approvalScenarioRepository;

    public ApprovalScenarioResource(
        ApprovalScenarioService approvalScenarioService,
        ApprovalScenarioRepository approvalScenarioRepository
    ) {
        this.approvalScenarioService = approvalScenarioService;
        this.approvalScenarioRepository = approvalScenarioRepository;
    }

    /**
     * {@code POST  /approval-scenarios} : Create a new approvalScenario.
     *
     * @param approvalScenarioDTO the approvalScenarioDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new approvalScenarioDTO, or with status {@code 400 (Bad Request)} if the approvalScenario has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<ApprovalScenarioDTO> createApprovalScenario(
        @Valid @RequestBody ApprovalScenarioDTO approvalScenarioDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to save ApprovalScenario : {}",
            approvalScenarioDTO
        );
        if (approvalScenarioDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new approvalScenario cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        approvalScenarioDTO = approvalScenarioService.save(approvalScenarioDTO);
        return ResponseEntity.created(
            new URI("/api/approval-scenarios/" + approvalScenarioDTO.getId())
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalScenarioDTO.getId().toString()
                )
            )
            .body(approvalScenarioDTO);
    }

    /**
     * {@code PUT  /approval-scenarios/:id} : Updates an existing approvalScenario.
     *
     * @param id the id of the approvalScenarioDTO to save.
     * @param approvalScenarioDTO the approvalScenarioDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalScenarioDTO,
     * or with status {@code 400 (Bad Request)} if the approvalScenarioDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the approvalScenarioDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApprovalScenarioDTO> updateApprovalScenario(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody ApprovalScenarioDTO approvalScenarioDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update ApprovalScenario : {}, {}",
            id,
            approvalScenarioDTO
        );
        if (approvalScenarioDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalScenarioDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalScenarioRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        approvalScenarioDTO = approvalScenarioService.update(
            approvalScenarioDTO
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalScenarioDTO.getId().toString()
                )
            )
            .body(approvalScenarioDTO);
    }

    /**
     * {@code PATCH  /approval-scenarios/:id} : Partial updates given fields of an existing approvalScenario, field will ignore if it is null
     *
     * @param id the id of the approvalScenarioDTO to save.
     * @param approvalScenarioDTO the approvalScenarioDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalScenarioDTO,
     * or with status {@code 400 (Bad Request)} if the approvalScenarioDTO is not valid,
     * or with status {@code 404 (Not Found)} if the approvalScenarioDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the approvalScenarioDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<ApprovalScenarioDTO> partialUpdateApprovalScenario(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody ApprovalScenarioDTO approvalScenarioDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update ApprovalScenario partially : {}, {}",
            id,
            approvalScenarioDTO
        );
        if (approvalScenarioDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalScenarioDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalScenarioRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<ApprovalScenarioDTO> result =
            approvalScenarioService.partialUpdate(approvalScenarioDTO);

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                approvalScenarioDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /approval-scenarios} : get all the approvalScenarios.
     *
     * @param pageable the pagination information.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of approvalScenarios in body.
     */
    @GetMapping("")
    public ResponseEntity<List<ApprovalScenarioDTO>> getAllApprovalScenarios(
        @org.springdoc.api.annotations.ParameterObject Pageable pageable
    ) {
        log.debug("REST request to get a page of ApprovalScenarios");
        Page<ApprovalScenarioDTO> page = approvalScenarioService.findAll(
            pageable
        );
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(
            ServletUriComponentsBuilder.fromCurrentRequest(),
            page
        );
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    /**
     * {@code GET  /approval-scenarios/:id} : get the "id" approvalScenario.
     *
     * @param id the id of the approvalScenarioDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the approvalScenarioDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApprovalScenarioDTO> getApprovalScenario(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to get ApprovalScenario : {}", id);
        Optional<ApprovalScenarioDTO> approvalScenarioDTO =
            approvalScenarioService.findOne(id);
        return ResponseUtil.wrapOrNotFound(approvalScenarioDTO);
    }

    /**
     * {@code DELETE  /approval-scenarios/:id} : delete the "id" approvalScenario.
     *
     * @param id the id of the approvalScenarioDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApprovalScenario(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete ApprovalScenario : {}", id);
        approvalScenarioService.delete(id);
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

package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.service.ApprovalGroupMemberService;
import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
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
 * REST controller for managing {@link com.mycompany.myapp.domain.ApprovalGroupMember}.
 */
@RestController
@RequestMapping("/api/approval-group-members")
public class ApprovalGroupMemberResource {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalGroupMemberResource.class
    );

    private static final String ENTITY_NAME = "approvalGroupMember";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final ApprovalGroupMemberService approvalGroupMemberService;

    private final ApprovalGroupMemberRepository approvalGroupMemberRepository;

    public ApprovalGroupMemberResource(
        ApprovalGroupMemberService approvalGroupMemberService,
        ApprovalGroupMemberRepository approvalGroupMemberRepository
    ) {
        this.approvalGroupMemberService = approvalGroupMemberService;
        this.approvalGroupMemberRepository = approvalGroupMemberRepository;
    }

    /**
     * {@code POST  /approval-group-members} : Create a new approvalGroupMember.
     *
     * @param approvalGroupMemberDTO the approvalGroupMemberDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new approvalGroupMemberDTO, or with status {@code 400 (Bad Request)} if the approvalGroupMember has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<ApprovalGroupMemberDTO> createApprovalGroupMember(
        @Valid @RequestBody ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to save ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );
        if (approvalGroupMemberDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new approvalGroupMember cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        approvalGroupMemberDTO = approvalGroupMemberService.save(
            approvalGroupMemberDTO
        );
        return ResponseEntity.created(
            new URI(
                "/api/approval-group-members/" + approvalGroupMemberDTO.getId()
            )
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalGroupMemberDTO.getId().toString()
                )
            )
            .body(approvalGroupMemberDTO);
    }

    /**
     * {@code PUT  /approval-group-members/:id} : Updates an existing approvalGroupMember.
     *
     * @param id the id of the approvalGroupMemberDTO to save.
     * @param approvalGroupMemberDTO the approvalGroupMemberDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalGroupMemberDTO,
     * or with status {@code 400 (Bad Request)} if the approvalGroupMemberDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the approvalGroupMemberDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApprovalGroupMemberDTO> updateApprovalGroupMember(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to update ApprovalGroupMember : {}, {}",
            id,
            approvalGroupMemberDTO
        );
        if (approvalGroupMemberDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalGroupMemberDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalGroupMemberRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        approvalGroupMemberDTO = approvalGroupMemberService.update(
            approvalGroupMemberDTO
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    approvalGroupMemberDTO.getId().toString()
                )
            )
            .body(approvalGroupMemberDTO);
    }

    /**
     * {@code PATCH  /approval-group-members/:id} : Partial updates given fields of an existing approvalGroupMember, field will ignore if it is null
     *
     * @param id the id of the approvalGroupMemberDTO to save.
     * @param approvalGroupMemberDTO the approvalGroupMemberDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated approvalGroupMemberDTO,
     * or with status {@code 400 (Bad Request)} if the approvalGroupMemberDTO is not valid,
     * or with status {@code 404 (Not Found)} if the approvalGroupMemberDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the approvalGroupMemberDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<
        ApprovalGroupMemberDTO
    > partialUpdateApprovalGroupMember(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) throws URISyntaxException {
        log.debug(
            "REST request to partial update ApprovalGroupMember partially : {}, {}",
            id,
            approvalGroupMemberDTO
        );
        if (approvalGroupMemberDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, approvalGroupMemberDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!approvalGroupMemberRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<ApprovalGroupMemberDTO> result =
            approvalGroupMemberService.partialUpdate(approvalGroupMemberDTO);

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                approvalGroupMemberDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /approval-group-members} : get all the approvalGroupMembers.
     *
     * @param eagerload flag to eager load entities from relationships (This is applicable for many-to-many).
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of approvalGroupMembers in body.
     */
    @GetMapping("")
    public List<ApprovalGroupMemberDTO> getAllApprovalGroupMembers(
        @RequestParam(
            name = "eagerload",
            required = false,
            defaultValue = "true"
        ) boolean eagerload
    ) {
        log.debug("REST request to get all ApprovalGroupMembers");
        return approvalGroupMemberService.findAll();
    }

    /**
     * {@code GET  /approval-group-members/:id} : get the "id" approvalGroupMember.
     *
     * @param id the id of the approvalGroupMemberDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the approvalGroupMemberDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApprovalGroupMemberDTO> getApprovalGroupMember(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to get ApprovalGroupMember : {}", id);
        Optional<ApprovalGroupMemberDTO> approvalGroupMemberDTO =
            approvalGroupMemberService.findOne(id);
        return ResponseUtil.wrapOrNotFound(approvalGroupMemberDTO);
    }

    /**
     * {@code DELETE  /approval-group-members/:id} : delete the "id" approvalGroupMember.
     *
     * @param id the id of the approvalGroupMemberDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApprovalGroupMember(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to delete ApprovalGroupMember : {}", id);
        approvalGroupMemberService.delete(id);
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

package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.service.ApprovalScenarioFullService;
import com.mycompany.myapp.service.dto.ApprovalScenarioFullDTO;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Objects;
import javax.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tech.jhipster.web.util.HeaderUtil;

/**
 * Luu kich ban nguoi duyet kem toan bo kho va buoc ky trong mot lan goi (man "Chinh sua kich ban nguoi duyet").
 */
@RestController
@RequestMapping("/api/approval-scenarios")
public class ApprovalScenarioFullResource {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioFullResource.class
    );

    private static final String ENTITY_NAME = "approvalScenario";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final ApprovalScenarioFullService approvalScenarioFullService;

    public ApprovalScenarioFullResource(
        ApprovalScenarioFullService approvalScenarioFullService
    ) {
        this.approvalScenarioFullService = approvalScenarioFullService;
    }

    /**
     * {@code POST  /approval-scenarios/full} : tao kich ban kem kho va buoc ky.
     *
     * @return {@code 201} kem cay kich ban da luu; {@code 400} du lieu sai; {@code 409} kho da thuoc kich ban khac.
     */
    @PostMapping("/full")
    public ResponseEntity<ApprovalScenarioFullDTO> createFull(
        @Valid @RequestBody ApprovalScenarioFullDTO dto
    ) throws URISyntaxException {
        log.debug(
            "REST request to create full ApprovalScenario : {}",
            dto.getName()
        );
        if (dto.getId() != null) {
            throw new BadRequestAlertException(
                "A new approvalScenario cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        ApprovalScenarioFullDTO result = approvalScenarioFullService.create(
            dto
        );
        return ResponseEntity.created(
            new URI("/api/approval-scenarios/" + result.getId())
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    result.getId().toString()
                )
            )
            .body(result);
    }

    /**
     * {@code PUT  /approval-scenarios/:id/full} : luu lai toan bo kich ban, kho va buoc ky.
     * Kho khong con trong request bi xoa; thu tu buoc ky lay theo thu tu trong mang steps.
     *
     * @return {@code 200} kem cay kich ban da luu; {@code 400} du lieu sai; {@code 404} khong co kich ban;
     * {@code 409} kho da thuoc kich ban khac.
     */
    @PutMapping("/{id}/full")
    public ResponseEntity<ApprovalScenarioFullDTO> updateFull(
        @PathVariable("id") Long id,
        @Valid @RequestBody ApprovalScenarioFullDTO dto
    ) {
        log.debug("REST request to update full ApprovalScenario : {}", id);
        if (dto.getId() != null && !Objects.equals(id, dto.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }
        ApprovalScenarioFullDTO result = approvalScenarioFullService.update(
            id,
            dto
        );
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    id.toString()
                )
            )
            .body(result);
    }
}

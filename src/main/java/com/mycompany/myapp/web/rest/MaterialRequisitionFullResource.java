package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.service.MaterialRequisitionFullService;
import com.mycompany.myapp.service.dto.MaterialRequisitionFullDTO;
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
 * Doc / luu / xoa phieu de nghi linh vat tu kem dong vat tu trong mot lan goi.
 */
@RestController
@RequestMapping("/api/material-requisitions")
public class MaterialRequisitionFullResource {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionFullResource.class
    );

    private static final String ENTITY_NAME = "materialRequisition";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final MaterialRequisitionFullService materialRequisitionFullService;

    public MaterialRequisitionFullResource(
        MaterialRequisitionFullService materialRequisitionFullService
    ) {
        this.materialRequisitionFullService = materialRequisitionFullService;
    }

    /**
     * {@code GET  /material-requisitions/:id/full} : phieu kem dong vat tu.
     *
     * @return {@code 200}; {@code 404} khong co phieu hoac phieu da xoa.
     */
    @GetMapping("/{id}/full")
    public MaterialRequisitionFullDTO getFull(@PathVariable("id") Long id) {
        log.debug("REST request to get full MaterialRequisition : {}", id);
        return materialRequisitionFullService.findOne(id);
    }

    /**
     * {@code POST  /material-requisitions/full} : tao phieu kem dong vat tu.
     *
     * @return {@code 201} kem phieu da luu; {@code 400} du lieu sai.
     */
    @PostMapping("/full")
    public ResponseEntity<MaterialRequisitionFullDTO> createFull(
        @Valid @RequestBody MaterialRequisitionFullDTO dto
    ) throws URISyntaxException {
        log.debug("REST request to create full MaterialRequisition");
        if (dto.getId() != null) {
            throw new BadRequestAlertException(
                "A new materialRequisition cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        MaterialRequisitionFullDTO result =
            materialRequisitionFullService.create(dto);
        return ResponseEntity.created(
            new URI("/api/material-requisitions/" + result.getId() + "/full")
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
     * {@code PUT  /material-requisitions/:id/full} : luu lai phieu va toan bo dong vat tu.
     * Dong khong con trong items bi xoa.
     *
     * @return {@code 200}; {@code 400} du lieu sai; {@code 404} khong co phieu; {@code 409} bo dong da co reel.
     */
    @PutMapping("/{id}/full")
    public MaterialRequisitionFullDTO updateFull(
        @PathVariable("id") Long id,
        @Valid @RequestBody MaterialRequisitionFullDTO dto
    ) {
        log.debug("REST request to update full MaterialRequisition : {}", id);
        if (dto.getId() != null && !Objects.equals(id, dto.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }
        return materialRequisitionFullService.update(id, dto);
    }

    /**
     * {@code DELETE  /material-requisitions/:id/full} : xoa mem phieu nhap (ghi deletedAt / deletedBy).
     *
     * @return {@code 204}; {@code 404} khong co phieu; {@code 409} phieu khong phai nhap.
     */
    @DeleteMapping("/{id}/full")
    public ResponseEntity<Void> deleteDraft(@PathVariable("id") Long id) {
        log.debug("REST request to delete draft MaterialRequisition : {}", id);
        materialRequisitionFullService.deleteDraft(id);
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

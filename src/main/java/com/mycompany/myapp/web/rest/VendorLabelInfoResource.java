package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.VendorLabelInfoRepository;
import com.mycompany.myapp.service.PalletVendorLabelInfoService;
import com.mycompany.myapp.service.VendorLabelInfoService;
import com.mycompany.myapp.service.dto.PalletVendorLabelInfoRequestDTO;
import com.mycompany.myapp.service.dto.PalletVendorLabelInfoResponseDTO;
import com.mycompany.myapp.service.dto.VendorLabelInfoDTO;
import com.mycompany.myapp.service.dto.VendorLabelInfoUserData5SumDTO;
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
 * REST controller for managing {@link com.mycompany.myapp.domain.VendorLabelInfo}.
 */
@RestController
@RequestMapping("/api/vendor-label-infos")
public class VendorLabelInfoResource {

    private static final Logger LOG = LoggerFactory.getLogger(
        VendorLabelInfoResource.class
    );

    private static final String ENTITY_NAME = "vendorLabelInfo";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final VendorLabelInfoService vendorLabelInfoService;

    private final VendorLabelInfoRepository vendorLabelInfoRepository;

    private final PalletVendorLabelInfoService palletVendorLabelInfoService;

    public VendorLabelInfoResource(
        VendorLabelInfoService vendorLabelInfoService,
        VendorLabelInfoRepository vendorLabelInfoRepository,
        PalletVendorLabelInfoService palletVendorLabelInfoService
    ) {
        this.vendorLabelInfoService = vendorLabelInfoService;
        this.vendorLabelInfoRepository = vendorLabelInfoRepository;
        this.palletVendorLabelInfoService = palletVendorLabelInfoService;
    }

    /**
     * {@code POST  /vendor-label-infos} : Create a new vendorLabelInfo.
     *
     * @param vendorLabelInfoDTO the vendorLabelInfoDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new vendorLabelInfoDTO, or with status {@code 400 (Bad Request)} if the vendorLabelInfo has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<VendorLabelInfoDTO> createVendorLabelInfo(
        @Valid @RequestBody VendorLabelInfoDTO vendorLabelInfoDTO
    ) throws URISyntaxException {
        LOG.debug(
            "REST request to save VendorLabelInfo : {}",
            vendorLabelInfoDTO
        );
        if (vendorLabelInfoDTO.getId() != null) {
            throw new BadRequestAlertException(
                "A new vendorLabelInfo cannot already have an ID",
                ENTITY_NAME,
                "idexists"
            );
        }
        vendorLabelInfoDTO = vendorLabelInfoService.save(vendorLabelInfoDTO);
        return ResponseEntity.created(
            new URI("/api/vendor-label-infos/" + vendorLabelInfoDTO.getId())
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    vendorLabelInfoDTO.getId().toString()
                )
            )
            .body(vendorLabelInfoDTO);
    }

    /**
     * {@code POST  /vendor-label-infos/pallet} : Create the vendor label information of one pallet.
     *
     * Every item of the body is saved into the table {@code vendor_label_info} and linked to the
     * pallet through the table {@code pallet_box_mapping}. The whole operation is transactional.
     *
     * @param requestDTO the pallet serial and its list of vendor label information.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the saved vendor label information.
     */
    @PostMapping("/pallet")
    public ResponseEntity<
        PalletVendorLabelInfoResponseDTO
    > createPalletVendorLabelInfo(
        @Valid @RequestBody PalletVendorLabelInfoRequestDTO requestDTO
    ) throws URISyntaxException {
        LOG.debug(
            "REST request to save VendorLabelInfo of pallet : {}",
            requestDTO
        );
        PalletVendorLabelInfoResponseDTO result =
            palletVendorLabelInfoService.savePalletWithVendorLabels(requestDTO);
        return ResponseEntity.created(
            new URI(
                "/api/vendor-label-infos/pallet/" + result.getSerialPallet()
            )
        )
            .headers(
                HeaderUtil.createEntityCreationAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    result.getSerialPallet()
                )
            )
            .body(result);
    }

    /**
     * {@code PUT  /vendor-label-infos/:id} : Updates an existing vendorLabelInfo.
     *
     * @param id the id of the vendorLabelInfoDTO to save.
     * @param vendorLabelInfoDTO the vendorLabelInfoDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated vendorLabelInfoDTO,
     * or with status {@code 400 (Bad Request)} if the vendorLabelInfoDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the vendorLabelInfoDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<VendorLabelInfoDTO> updateVendorLabelInfo(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody VendorLabelInfoDTO vendorLabelInfoDTO
    ) throws URISyntaxException {
        LOG.debug(
            "REST request to update VendorLabelInfo : {}, {}",
            id,
            vendorLabelInfoDTO
        );
        if (vendorLabelInfoDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, vendorLabelInfoDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!vendorLabelInfoRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        vendorLabelInfoDTO = vendorLabelInfoService.update(vendorLabelInfoDTO);
        return ResponseEntity.ok()
            .headers(
                HeaderUtil.createEntityUpdateAlert(
                    applicationName,
                    false,
                    ENTITY_NAME,
                    vendorLabelInfoDTO.getId().toString()
                )
            )
            .body(vendorLabelInfoDTO);
    }

    /**
     * {@code PATCH  /vendor-label-infos/:id} : Partial updates given fields of an existing vendorLabelInfo, field will ignore if it is null
     *
     * @param id the id of the vendorLabelInfoDTO to save.
     * @param vendorLabelInfoDTO the vendorLabelInfoDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated vendorLabelInfoDTO,
     * or with status {@code 400 (Bad Request)} if the vendorLabelInfoDTO is not valid,
     * or with status {@code 404 (Not Found)} if the vendorLabelInfoDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the vendorLabelInfoDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(
        value = "/{id}",
        consumes = { "application/json", "application/merge-patch+json" }
    )
    public ResponseEntity<VendorLabelInfoDTO> partialUpdateVendorLabelInfo(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody VendorLabelInfoDTO vendorLabelInfoDTO
    ) throws URISyntaxException {
        LOG.debug(
            "REST request to partial update VendorLabelInfo partially : {}, {}",
            id,
            vendorLabelInfoDTO
        );
        if (vendorLabelInfoDTO.getId() == null) {
            throw new BadRequestAlertException(
                "Invalid id",
                ENTITY_NAME,
                "idnull"
            );
        }
        if (!Objects.equals(id, vendorLabelInfoDTO.getId())) {
            throw new BadRequestAlertException(
                "Invalid ID",
                ENTITY_NAME,
                "idinvalid"
            );
        }

        if (!vendorLabelInfoRepository.existsById(id)) {
            throw new BadRequestAlertException(
                "Entity not found",
                ENTITY_NAME,
                "idnotfound"
            );
        }

        Optional<VendorLabelInfoDTO> result =
            vendorLabelInfoService.partialUpdate(vendorLabelInfoDTO);

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(
                applicationName,
                false,
                ENTITY_NAME,
                vendorLabelInfoDTO.getId().toString()
            )
        );
    }

    /**
     * {@code GET  /vendor-label-infos} : get all the vendorLabelInfos.
     *
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of vendorLabelInfos in body.
     */
    @GetMapping("")
    public List<VendorLabelInfoDTO> getAllVendorLabelInfos() {
        LOG.debug("REST request to get all VendorLabelInfos");
        return vendorLabelInfoService.findAll();
    }

    /**
     * {@code GET  /vendor-label-infos/:id} : get the "id" vendorLabelInfo.
     *
     * @param id the id of the vendorLabelInfoDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the vendorLabelInfoDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<VendorLabelInfoDTO> getVendorLabelInfo(
        @PathVariable("id") Long id
    ) {
        LOG.debug("REST request to get VendorLabelInfo : {}", id);
        Optional<VendorLabelInfoDTO> vendorLabelInfoDTO =
            vendorLabelInfoService.findOne(id);
        return ResponseUtil.wrapOrNotFound(vendorLabelInfoDTO);
    }

    /**
     * {@code DELETE  /vendor-label-infos/:id} : delete the "id" vendorLabelInfo.
     *
     * @param id the id of the vendorLabelInfoDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVendorLabelInfo(
        @PathVariable("id") Long id
    ) {
        LOG.debug("REST request to delete VendorLabelInfo : {}", id);
        vendorLabelInfoService.delete(id);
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

    /**
     * {@code GET  /vendor-label-infos/sum-by-user-data-5/{userData5}} : aggregate the
     * {@code initial_quantity} per {@code sap_code} for records whose
     * {@code user_data_5} equals the given value.
     *
     * @param userData5 the value of {@code user_data_5} to filter on.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the
     *         list of aggregation results, one per {@code sap_code}.
     */
    @GetMapping("/sum-by-user-data-5/{userData5}")
    public ResponseEntity<
        List<VendorLabelInfoUserData5SumDTO>
    > sumInitialQuantityByUserData5(@PathVariable String userData5) {
        LOG.debug(
            "REST request to sum initial_quantity by sap_code for userData5 : {}",
            userData5
        );
        List<VendorLabelInfoUserData5SumDTO> result =
            vendorLabelInfoService.sumInitialQuantityByUserData5(userData5);
        return ResponseEntity.ok(result);
    }

    /**
     * {@code GET  /vendor-label-infos/qrcode/{vendorQrCode}} : get all the vendorLabelInfos by vendorQrCode.
     *
     * @param vendorQrCode the value of {@code vendor_qr_code} to filter on.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of vendorLabelInfos in body.
     */
    /**
     * {@code GET  /vendor-label-infos/lookup?code=} : scan nhanh — thùng theo ReelID, không có thì theo chuỗi QR tem NCC.
     * Dùng query param vì chuỗi QR có thể chứa ký tự không đi được trong path (/, #, ...).
     *
     * @param code mã quét.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of vendorLabelInfos in body.
     */
    @GetMapping("/lookup")
    public ResponseEntity<List<VendorLabelInfoDTO>> lookupByCode(
        @RequestParam("code") String code
    ) {
        LOG.debug("REST request to lookup VendorLabelInfo by code : {}", code);
        return ResponseEntity.ok(vendorLabelInfoService.lookupByCode(code));
    }

    @GetMapping("/qrcode/{vendorQrCode}")
    public ResponseEntity<List<VendorLabelInfoDTO>> findLabalInfoByQRCode(
        @PathVariable String vendorQrCode
    ) {
        LOG.debug(
            "REST request to get VendorLabelInfo list by vendorQrCode : {}",
            vendorQrCode
        );
        List<VendorLabelInfoDTO> result =
            vendorLabelInfoService.findLabalInfoByQRCode(vendorQrCode);
        return ResponseEntity.ok(result);
    }
}

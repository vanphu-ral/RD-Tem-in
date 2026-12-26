package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.service.MaterialRequisitionTransferService;
import com.mycompany.myapp.service.dto.MaterialRequisitionProgressDTO;
import com.mycompany.myapp.service.dto.MaterialRequisitionSessionDTO;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

/**
 * Tien do xuat va cac phien xuat cua phieu de nghi linh (man Xuat chuyen kho).
 */
@RestController
@RequestMapping("/api/material-requisitions")
public class MaterialRequisitionTransferResource {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionTransferResource.class
    );

    private final MaterialRequisitionTransferService transferService;

    public MaterialRequisitionTransferResource(
        MaterialRequisitionTransferService transferService
    ) {
        this.transferService = transferService;
    }

    /**
     * {@code GET  /material-requisitions/progress?ids=12,11,9} : tien do xuat cua nhieu phieu.
     *
     * @return {@code 200} moi id mot dong, dung thu tu ids; phieu chua xuat = 0.
     */
    @GetMapping("/progress")
    public List<MaterialRequisitionProgressDTO> getProgress(
        @RequestParam("ids") Set<Long> ids
    ) {
        log.debug("REST request to get progress of requisitions : {}", ids);
        return transferService.findProgress(ids);
    }

    /**
     * {@code GET  /material-requisitions/:id/sessions} : cac phien chua xoa cua phieu kem dong da xuat.
     *
     * @return {@code 200}; phieu chua co phien = danh sach rong.
     */
    @GetMapping("/{id}/sessions")
    public List<MaterialRequisitionSessionDTO> getSessions(
        @PathVariable("id") Long id
    ) {
        log.debug("REST request to get sessions of requisition : {}", id);
        return transferService.findSessions(id);
    }
}

package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.service.WmsInternalImportService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Proxy POST yêu cầu nhập kho nội bộ sang WMS.
 */
@RestController
@RequestMapping("/api/import-requirements")
public class WmsInternalImportResource {

    private static final Logger LOG = LoggerFactory.getLogger(
        WmsInternalImportResource.class
    );

    private final WmsInternalImportService wmsInternalImportService;

    public WmsInternalImportResource(
        WmsInternalImportService wmsInternalImportService
    ) {
        this.wmsInternalImportService = wmsInternalImportService;
    }

    /**
     * {@code POST  /import-requirements/wms/internal} : chuyển tiếp toàn bộ body
     * sang WMS và trả lại đúng phản hồi của WMS.
     */
    @PostMapping(
        value = "/wms/internal",
        consumes = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<byte[]> forwardToWms(@RequestBody byte[] body) {
        LOG.debug("REST request to forward internal import to WMS");
        return wmsInternalImportService.forward(body);
    }
}

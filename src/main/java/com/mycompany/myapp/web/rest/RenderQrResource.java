package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import com.mycompany.renderQr.dto.RenderQrRequest;
import com.mycompany.renderQr.service.RenderQrService;
import javax.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/render-qr")
public class RenderQrResource {

    private static final Logger LOG = LoggerFactory.getLogger(
        RenderQrResource.class
    );

    private static final String ENTITY_NAME = "renderQr";

    private final RenderQrService renderQrService;

    @Autowired
    public RenderQrResource(RenderQrService renderQrService) {
        this.renderQrService = renderQrService;
    }

    /**
     * {@code POST /api/render-qr} : Render QR labels to a PDF using the
     * template matching the requested paper size.
     *
     * @param request the render request containing the labels and paper size.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the
     *         PDF binary in body.
     */
    @PostMapping(produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> renderQr(
        @Valid @RequestBody RenderQrRequest request
    ) {
        LOG.debug(
            "REST request to render QR labels with paper size {}",
            request.getPaperSize()
        );

        if (request.getLabels() == null || request.getLabels().isEmpty()) {
            throw new BadRequestAlertException(
                "Label list cannot be empty",
                ENTITY_NAME,
                "labelempty"
            );
        }

        byte[] pdfBytes = renderQrService.renderQrPdf(request);

        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=qr-labels-" +
                System.currentTimeMillis() +
                ".pdf"
            )
            .body(pdfBytes);
    }
}

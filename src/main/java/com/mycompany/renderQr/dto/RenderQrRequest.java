package com.mycompany.renderQr.dto;

import java.io.Serializable;
import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.NotNull;

/**
 * Request body for rendering QR labels to a PDF.
 */
public class RenderQrRequest implements Serializable {

    private static final long serialVersionUID = 1L;

    @Valid
    @NotNull
    @NotEmpty
    private List<RenderQrLabelDTO> labels;

    @NotNull
    private String paperSize;

    public List<RenderQrLabelDTO> getLabels() {
        return labels;
    }

    public void setLabels(List<RenderQrLabelDTO> labels) {
        this.labels = labels;
    }

    public String getPaperSize() {
        return paperSize;
    }

    public void setPaperSize(String paperSize) {
        this.paperSize = paperSize;
    }
}

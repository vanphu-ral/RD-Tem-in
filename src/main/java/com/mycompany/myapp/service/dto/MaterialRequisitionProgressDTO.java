package com.mycompany.myapp.service.dto;

import java.io.Serializable;
import java.math.BigDecimal;

/** Tien do xuat cua mot phieu de nghi linh, cong tu moi phien chua xoa. */
public class MaterialRequisitionProgressDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    /** material_requisition.id. */
    private Long id;
    private BigDecimal requiredQuantity = BigDecimal.ZERO;
    /** SL da xuat, moi ma vat tu tinh toi da bang SL yeu cau. */
    private BigDecimal exportedQuantity = BigDecimal.ZERO;
    /** So thung da scan + so lan khai bao SL. */
    private long boxCount;
    /** So phien cua phieu, ke ca phien chua co thung. */
    private long sessionCount;

    public MaterialRequisitionProgressDTO() {}

    public MaterialRequisitionProgressDTO(Long id) {
        this.id = id;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public BigDecimal getRequiredQuantity() {
        return requiredQuantity;
    }

    public void setRequiredQuantity(BigDecimal requiredQuantity) {
        this.requiredQuantity = requiredQuantity;
    }

    public BigDecimal getExportedQuantity() {
        return exportedQuantity;
    }

    public void setExportedQuantity(BigDecimal exportedQuantity) {
        this.exportedQuantity = exportedQuantity;
    }

    public long getBoxCount() {
        return boxCount;
    }

    public void setBoxCount(long boxCount) {
        this.boxCount = boxCount;
    }

    public long getSessionCount() {
        return sessionCount;
    }

    public void setSessionCount(long sessionCount) {
        this.sessionCount = sessionCount;
    }
}

package com.mycompany.myapp.domain;

import java.io.Serializable;
import javax.persistence.*;
import javax.validation.constraints.NotNull;

/**
 * Lien ket phien chuyen kho (warehouse_transfer_session) voi phieu de nghi linh vat tu
 * (material_requisition): mot phien gom nhieu phieu, mot phieu co the nam trong nhieu phien.
 */
@Entity
@Table(name = "whts_mr")
public class WhtsMr implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @NotNull
    @Column(name = "warehouse_transfer_session_id", nullable = false)
    private Long warehouseTransferSessionId;

    @NotNull
    @Column(name = "material_requisition_id", nullable = false)
    private Long materialRequisitionId;

    public WhtsMr() {}

    public WhtsMr(Long warehouseTransferSessionId, Long materialRequisitionId) {
        this.warehouseTransferSessionId = warehouseTransferSessionId;
        this.materialRequisitionId = materialRequisitionId;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getWarehouseTransferSessionId() {
        return warehouseTransferSessionId;
    }

    public void setWarehouseTransferSessionId(Long warehouseTransferSessionId) {
        this.warehouseTransferSessionId = warehouseTransferSessionId;
    }

    public Long getMaterialRequisitionId() {
        return materialRequisitionId;
    }

    public void setMaterialRequisitionId(Long materialRequisitionId) {
        this.materialRequisitionId = materialRequisitionId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof WhtsMr)) {
            return false;
        }
        return getId() != null && getId().equals(((WhtsMr) o).getId());
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "WhtsMr{" +
            "id=" + getId() +
            ", warehouseTransferSessionId=" + getWarehouseTransferSessionId() +
            ", materialRequisitionId=" + getMaterialRequisitionId() +
            "}";
    }
}

package com.mycompany.myapp.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link com.mycompany.myapp.domain.MaterialRequisitionItem} entity.
 */
@Schema(description = "Dong vat tu cua yeu cau linh")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisitionItemDTO implements Serializable {

    private Long id;

    @NotNull
    @Size(max = 64)
    private String itemCode;

    @Size(max = 200)
    private String itemName;

    @Size(max = 50)
    private String partNumber;

    @Size(max = 24)
    private String uom;

    @NotNull
    private BigDecimal quantity;

    @NotNull
    private MaterialRequisitionDTO materialRequisition;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getItemCode() {
        return itemCode;
    }

    public void setItemCode(String itemCode) {
        this.itemCode = itemCode;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getPartNumber() {
        return partNumber;
    }

    public void setPartNumber(String partNumber) {
        this.partNumber = partNumber;
    }

    public String getUom() {
        return uom;
    }

    public void setUom(String uom) {
        this.uom = uom;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public MaterialRequisitionDTO getMaterialRequisition() {
        return materialRequisition;
    }

    public void setMaterialRequisition(
        MaterialRequisitionDTO materialRequisition
    ) {
        this.materialRequisition = materialRequisition;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof MaterialRequisitionItemDTO)) {
            return false;
        }

        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            (MaterialRequisitionItemDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, materialRequisitionItemDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "MaterialRequisitionItemDTO{" +
            "id=" + getId() +
            ", itemCode='" + getItemCode() + "'" +
            ", itemName='" + getItemName() + "'" +
            ", partNumber='" + getPartNumber() + "'" +
            ", uom='" + getUom() + "'" +
            ", quantity=" + getQuantity() +
            ", materialRequisition=" + getMaterialRequisition() +
            "}";
    }
}

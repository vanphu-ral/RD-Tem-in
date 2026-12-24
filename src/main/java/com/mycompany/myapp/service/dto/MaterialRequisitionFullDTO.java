package com.mycompany.myapp.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.Digits;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.PositiveOrZero;
import javax.validation.constraints.Size;

/**
 * Phieu de nghi linh kem toan bo dong vat tu, dung cho /api/material-requisitions/.../full.
 * itemCount, totalQuantity, createdAt, updatedAt do server tu dien.
 */
@Schema(
    description = "Phieu de nghi linh vat tu kem dong vat tu (luu trong mot transaction)"
)
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisitionFullDTO extends MaterialRequisitionDTO {

    private static final long serialVersionUID = 1L;

    /** Bat buoc gui (co the la mang rong) de tranh xoa nham toan bo dong khi thieu truong nay. */
    @NotNull
    @Valid
    private List<@NotNull Item> items;

    public List<Item> getItems() {
        return items;
    }

    public void setItems(List<Item> items) {
        this.items = items;
    }

    /** Mot dong vat tu. id co gia tri = sua dong cu, bo trong = them dong moi. */
    @Schema(name = "MaterialRequisitionFullItem")
    public static class Item implements Serializable {

        private static final long serialVersionUID = 1L;

        private Long id;

        @NotBlank
        @Size(max = 64)
        private String itemCode;

        @Size(max = 200)
        private String itemName;

        @Size(max = 50)
        private String partNumber;

        @Size(max = 24)
        private String uom;

        @NotNull
        @PositiveOrZero
        @Digits(integer = 15, fraction = 3)
        private BigDecimal quantity;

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
    }
}

package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import javax.persistence.*;
import javax.validation.constraints.*;

/**
 * Dong vat tu cua yeu cau linh
 */
@Entity
@Table(name = "material_requisition_items")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisitionItem implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @NotNull
    @Size(max = 64)
    @Column(name = "item_code", length = 64, nullable = false)
    private String itemCode;

    @Size(max = 200)
    @Column(name = "item_name", length = 200)
    private String itemName;

    @Size(max = 50)
    @Column(name = "part_number", length = 50)
    private String partNumber;

    @Size(max = 24)
    @Column(name = "uom", length = 24)
    private String uom;

    @NotNull
    @Column(name = "quantity", precision = 18, scale = 3, nullable = false)
    private BigDecimal quantity;

    @OneToMany(fetch = FetchType.LAZY, mappedBy = "materialRequisitionItem")
    @JsonIgnoreProperties(
        value = { "materialRequisitionItem" },
        allowSetters = true
    )
    private Set<MaterialRequisitionDetail> details = new HashSet<>();

    @ManyToOne(optional = false)
    @NotNull
    @JsonIgnoreProperties(value = { "items" }, allowSetters = true)
    private MaterialRequisition materialRequisition;

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public MaterialRequisitionItem id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getItemCode() {
        return this.itemCode;
    }

    public MaterialRequisitionItem itemCode(String itemCode) {
        this.setItemCode(itemCode);
        return this;
    }

    public void setItemCode(String itemCode) {
        this.itemCode = itemCode;
    }

    public String getItemName() {
        return this.itemName;
    }

    public MaterialRequisitionItem itemName(String itemName) {
        this.setItemName(itemName);
        return this;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getPartNumber() {
        return this.partNumber;
    }

    public MaterialRequisitionItem partNumber(String partNumber) {
        this.setPartNumber(partNumber);
        return this;
    }

    public void setPartNumber(String partNumber) {
        this.partNumber = partNumber;
    }

    public String getUom() {
        return this.uom;
    }

    public MaterialRequisitionItem uom(String uom) {
        this.setUom(uom);
        return this;
    }

    public void setUom(String uom) {
        this.uom = uom;
    }

    public BigDecimal getQuantity() {
        return this.quantity;
    }

    public MaterialRequisitionItem quantity(BigDecimal quantity) {
        this.setQuantity(quantity);
        return this;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public Set<MaterialRequisitionDetail> getDetails() {
        return this.details;
    }

    public void setDetails(
        Set<MaterialRequisitionDetail> materialRequisitionDetails
    ) {
        if (this.details != null) {
            this.details.forEach(i -> i.setMaterialRequisitionItem(null));
        }
        if (materialRequisitionDetails != null) {
            materialRequisitionDetails.forEach(i ->
                i.setMaterialRequisitionItem(this)
            );
        }
        this.details = materialRequisitionDetails;
    }

    public MaterialRequisitionItem details(
        Set<MaterialRequisitionDetail> materialRequisitionDetails
    ) {
        this.setDetails(materialRequisitionDetails);
        return this;
    }

    public MaterialRequisitionItem addDetails(
        MaterialRequisitionDetail materialRequisitionDetail
    ) {
        this.details.add(materialRequisitionDetail);
        materialRequisitionDetail.setMaterialRequisitionItem(this);
        return this;
    }

    public MaterialRequisitionItem removeDetails(
        MaterialRequisitionDetail materialRequisitionDetail
    ) {
        this.details.remove(materialRequisitionDetail);
        materialRequisitionDetail.setMaterialRequisitionItem(null);
        return this;
    }

    public MaterialRequisition getMaterialRequisition() {
        return this.materialRequisition;
    }

    public void setMaterialRequisition(
        MaterialRequisition materialRequisition
    ) {
        this.materialRequisition = materialRequisition;
    }

    public MaterialRequisitionItem materialRequisition(
        MaterialRequisition materialRequisition
    ) {
        this.setMaterialRequisition(materialRequisition);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof MaterialRequisitionItem)) {
            return false;
        }
        return (
            getId() != null &&
            getId().equals(((MaterialRequisitionItem) o).getId())
        );
    }

    @Override
    public int hashCode() {
        // see https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "MaterialRequisitionItem{" +
            "id=" + getId() +
            ", itemCode='" + getItemCode() + "'" +
            ", itemName='" + getItemName() + "'" +
            ", partNumber='" + getPartNumber() + "'" +
            ", uom='" + getUom() + "'" +
            ", quantity=" + getQuantity() +
            "}";
    }
}

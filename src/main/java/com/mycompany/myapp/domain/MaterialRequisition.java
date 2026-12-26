package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import javax.persistence.*;
import javax.validation.constraints.*;
import org.hibernate.annotations.DynamicInsert;

/**
 * Yeu cau linh vat tu (header, theo cau truc OWTQ cua SAP B1)
 */
@Entity
@DynamicInsert // bo qua cot null khi insert de default trong DB co tac dung
@Table(name = "material_requisition")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisition implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Size(max = 50)
    @Column(name = "request_code", length = 50, unique = true)
    private String requestCode;

    @Column(name = "doc_entry")
    private Integer docEntry;

    @Column(name = "doc_num")
    private Integer docNum;

    @Size(max = 10)
    @Column(name = "doc_type", length = 10)
    private String docType;

    /**
     * Y hoac N, mac dinh N
     */
    @Size(max = 1)
    @Pattern(regexp = "^[YN]$")
    @Column(name = "canceled", length = 1)
    private String canceled;

    @Size(max = 20)
    @Column(name = "obj_type", length = 20)
    private String objType;

    @Column(name = "doc_date")
    private LocalDate docDate;

    @Column(name = "doc_due_date")
    private LocalDate docDueDate;

    @Column(name = "tax_date")
    private LocalDate taxDate;

    @Size(max = 3)
    @Column(name = "doc_cur", length = 3)
    private String docCur;

    @Column(name = "doc_total", precision = 19, scale = 6)
    private BigDecimal docTotal;

    @Column(name = "doc_total_sy", precision = 19, scale = 6)
    private BigDecimal docTotalSy;

    @Column(name = "max_1099", precision = 19, scale = 6)
    private BigDecimal max1099;

    @Size(max = 100)
    @Column(name = "ref1", length = 100)
    private String ref1;

    @Size(max = 255)
    @Column(name = "jrnl_memo", length = 255)
    private String jrnlMemo;

    @Column(name = "doc_time")
    private Integer docTime;

    @Size(max = 20)
    @Column(name = "filler", length = 20)
    private String filler;

    @Size(max = 20)
    @Column(name = "from_whs_code", length = 20)
    private String fromWhsCode;

    @Size(max = 20)
    @Column(name = "to_whs_code", length = 20)
    private String toWhsCode;

    @Size(max = 100)
    @Column(name = "u_pur_nv_giao", length = 100)
    private String uPurNvGiao;

    @Size(max = 100)
    @Column(name = "u_pur_nv_nhan", length = 100)
    private String uPurNvNhan;

    @Column(name = "item_count")
    private Integer itemCount;

    @Column(name = "total_quantity")
    private Integer totalQuantity;

    @Column(name = "user_sign")
    private Integer userSign;

    @Column(name = "station_id")
    private Integer stationId;

    @Column(name = "create_date")
    private LocalDate createDate;

    @Column(name = "create_ts")
    private Integer createTs;

    @Column(name = "update_date")
    private LocalDate updateDate;

    @Column(name = "update_ts")
    private Integer updateTs;

    @Size(max = 50)
    @Column(name = "source", length = 50)
    private String source;

    @Column(name = "approver_scenario_id")
    private Integer approverScenarioId;

    @Size(max = 50)
    @Column(name = "approver", length = 50)
    private String approver;

    @Size(max = 255)
    @Column(name = "description", length = 255)
    private String description;

    @Size(max = 50)
    @Column(name = "status", length = 50)
    private String status;

    @Size(max = 50)
    @Column(name = "created_by", length = 50)
    private String createdBy;

    @Column(name = "created_at")
    private Instant createdAt;

    @Size(max = 50)
    @Column(name = "updated_by", length = 50)
    private String updatedBy;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Size(max = 50)
    @Column(name = "deleted_by", length = 50)
    private String deletedBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "rejected_at")
    private Instant rejectedAt;

    @Size(max = 500)
    @Column(name = "reject_reason", length = 500)
    private String rejectReason;

    @OneToMany(fetch = FetchType.LAZY, mappedBy = "materialRequisition")
    @JsonIgnoreProperties(
        value = { "details", "materialRequisition" },
        allowSetters = true
    )
    private Set<MaterialRequisitionItem> items = new HashSet<>();

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public MaterialRequisition id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRequestCode() {
        return this.requestCode;
    }

    public MaterialRequisition requestCode(String requestCode) {
        this.setRequestCode(requestCode);
        return this;
    }

    public void setRequestCode(String requestCode) {
        this.requestCode = requestCode;
    }

    public Integer getDocEntry() {
        return this.docEntry;
    }

    public MaterialRequisition docEntry(Integer docEntry) {
        this.setDocEntry(docEntry);
        return this;
    }

    public void setDocEntry(Integer docEntry) {
        this.docEntry = docEntry;
    }

    public Integer getDocNum() {
        return this.docNum;
    }

    public MaterialRequisition docNum(Integer docNum) {
        this.setDocNum(docNum);
        return this;
    }

    public void setDocNum(Integer docNum) {
        this.docNum = docNum;
    }

    public String getDocType() {
        return this.docType;
    }

    public MaterialRequisition docType(String docType) {
        this.setDocType(docType);
        return this;
    }

    public void setDocType(String docType) {
        this.docType = docType;
    }

    public String getCanceled() {
        return this.canceled;
    }

    public MaterialRequisition canceled(String canceled) {
        this.setCanceled(canceled);
        return this;
    }

    public void setCanceled(String canceled) {
        this.canceled = canceled;
    }

    public String getObjType() {
        return this.objType;
    }

    public MaterialRequisition objType(String objType) {
        this.setObjType(objType);
        return this;
    }

    public void setObjType(String objType) {
        this.objType = objType;
    }

    public LocalDate getDocDate() {
        return this.docDate;
    }

    public MaterialRequisition docDate(LocalDate docDate) {
        this.setDocDate(docDate);
        return this;
    }

    public void setDocDate(LocalDate docDate) {
        this.docDate = docDate;
    }

    public LocalDate getDocDueDate() {
        return this.docDueDate;
    }

    public MaterialRequisition docDueDate(LocalDate docDueDate) {
        this.setDocDueDate(docDueDate);
        return this;
    }

    public void setDocDueDate(LocalDate docDueDate) {
        this.docDueDate = docDueDate;
    }

    public LocalDate getTaxDate() {
        return this.taxDate;
    }

    public MaterialRequisition taxDate(LocalDate taxDate) {
        this.setTaxDate(taxDate);
        return this;
    }

    public void setTaxDate(LocalDate taxDate) {
        this.taxDate = taxDate;
    }

    public String getDocCur() {
        return this.docCur;
    }

    public MaterialRequisition docCur(String docCur) {
        this.setDocCur(docCur);
        return this;
    }

    public void setDocCur(String docCur) {
        this.docCur = docCur;
    }

    public BigDecimal getDocTotal() {
        return this.docTotal;
    }

    public MaterialRequisition docTotal(BigDecimal docTotal) {
        this.setDocTotal(docTotal);
        return this;
    }

    public void setDocTotal(BigDecimal docTotal) {
        this.docTotal = docTotal;
    }

    public BigDecimal getDocTotalSy() {
        return this.docTotalSy;
    }

    public MaterialRequisition docTotalSy(BigDecimal docTotalSy) {
        this.setDocTotalSy(docTotalSy);
        return this;
    }

    public void setDocTotalSy(BigDecimal docTotalSy) {
        this.docTotalSy = docTotalSy;
    }

    public BigDecimal getMax1099() {
        return this.max1099;
    }

    public MaterialRequisition max1099(BigDecimal max1099) {
        this.setMax1099(max1099);
        return this;
    }

    public void setMax1099(BigDecimal max1099) {
        this.max1099 = max1099;
    }

    public String getRef1() {
        return this.ref1;
    }

    public MaterialRequisition ref1(String ref1) {
        this.setRef1(ref1);
        return this;
    }

    public void setRef1(String ref1) {
        this.ref1 = ref1;
    }

    public String getJrnlMemo() {
        return this.jrnlMemo;
    }

    public MaterialRequisition jrnlMemo(String jrnlMemo) {
        this.setJrnlMemo(jrnlMemo);
        return this;
    }

    public void setJrnlMemo(String jrnlMemo) {
        this.jrnlMemo = jrnlMemo;
    }

    public Integer getDocTime() {
        return this.docTime;
    }

    public MaterialRequisition docTime(Integer docTime) {
        this.setDocTime(docTime);
        return this;
    }

    public void setDocTime(Integer docTime) {
        this.docTime = docTime;
    }

    public String getFiller() {
        return this.filler;
    }

    public MaterialRequisition filler(String filler) {
        this.setFiller(filler);
        return this;
    }

    public void setFiller(String filler) {
        this.filler = filler;
    }

    public String getFromWhsCode() {
        return this.fromWhsCode;
    }

    public MaterialRequisition fromWhsCode(String fromWhsCode) {
        this.setFromWhsCode(fromWhsCode);
        return this;
    }

    public void setFromWhsCode(String fromWhsCode) {
        this.fromWhsCode = fromWhsCode;
    }

    public String getToWhsCode() {
        return this.toWhsCode;
    }

    public MaterialRequisition toWhsCode(String toWhsCode) {
        this.setToWhsCode(toWhsCode);
        return this;
    }

    public void setToWhsCode(String toWhsCode) {
        this.toWhsCode = toWhsCode;
    }

    public String getuPurNvGiao() {
        return this.uPurNvGiao;
    }

    public MaterialRequisition uPurNvGiao(String uPurNvGiao) {
        this.setuPurNvGiao(uPurNvGiao);
        return this;
    }

    public void setuPurNvGiao(String uPurNvGiao) {
        this.uPurNvGiao = uPurNvGiao;
    }

    public String getuPurNvNhan() {
        return this.uPurNvNhan;
    }

    public MaterialRequisition uPurNvNhan(String uPurNvNhan) {
        this.setuPurNvNhan(uPurNvNhan);
        return this;
    }

    public void setuPurNvNhan(String uPurNvNhan) {
        this.uPurNvNhan = uPurNvNhan;
    }

    public Integer getItemCount() {
        return this.itemCount;
    }

    public MaterialRequisition itemCount(Integer itemCount) {
        this.setItemCount(itemCount);
        return this;
    }

    public void setItemCount(Integer itemCount) {
        this.itemCount = itemCount;
    }

    public Integer getTotalQuantity() {
        return this.totalQuantity;
    }

    public MaterialRequisition totalQuantity(Integer totalQuantity) {
        this.setTotalQuantity(totalQuantity);
        return this;
    }

    public void setTotalQuantity(Integer totalQuantity) {
        this.totalQuantity = totalQuantity;
    }

    public Integer getUserSign() {
        return this.userSign;
    }

    public MaterialRequisition userSign(Integer userSign) {
        this.setUserSign(userSign);
        return this;
    }

    public void setUserSign(Integer userSign) {
        this.userSign = userSign;
    }

    public Integer getStationId() {
        return this.stationId;
    }

    public MaterialRequisition stationId(Integer stationId) {
        this.setStationId(stationId);
        return this;
    }

    public void setStationId(Integer stationId) {
        this.stationId = stationId;
    }

    public LocalDate getCreateDate() {
        return this.createDate;
    }

    public MaterialRequisition createDate(LocalDate createDate) {
        this.setCreateDate(createDate);
        return this;
    }

    public void setCreateDate(LocalDate createDate) {
        this.createDate = createDate;
    }

    public Integer getCreateTs() {
        return this.createTs;
    }

    public MaterialRequisition createTs(Integer createTs) {
        this.setCreateTs(createTs);
        return this;
    }

    public void setCreateTs(Integer createTs) {
        this.createTs = createTs;
    }

    public LocalDate getUpdateDate() {
        return this.updateDate;
    }

    public MaterialRequisition updateDate(LocalDate updateDate) {
        this.setUpdateDate(updateDate);
        return this;
    }

    public void setUpdateDate(LocalDate updateDate) {
        this.updateDate = updateDate;
    }

    public Integer getUpdateTs() {
        return this.updateTs;
    }

    public MaterialRequisition updateTs(Integer updateTs) {
        this.setUpdateTs(updateTs);
        return this;
    }

    public void setUpdateTs(Integer updateTs) {
        this.updateTs = updateTs;
    }

    public String getSource() {
        return this.source;
    }

    public MaterialRequisition source(String source) {
        this.setSource(source);
        return this;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public Integer getApproverScenarioId() {
        return this.approverScenarioId;
    }

    public MaterialRequisition approverScenarioId(Integer approverScenarioId) {
        this.setApproverScenarioId(approverScenarioId);
        return this;
    }

    public void setApproverScenarioId(Integer approverScenarioId) {
        this.approverScenarioId = approverScenarioId;
    }

    public String getApprover() {
        return this.approver;
    }

    public MaterialRequisition approver(String approver) {
        this.setApprover(approver);
        return this;
    }

    public void setApprover(String approver) {
        this.approver = approver;
    }

    public String getDescription() {
        return this.description;
    }

    public MaterialRequisition description(String description) {
        this.setDescription(description);
        return this;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return this.status;
    }

    public MaterialRequisition status(String status) {
        this.setStatus(status);
        return this;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCreatedBy() {
        return this.createdBy;
    }

    public MaterialRequisition createdBy(String createdBy) {
        this.setCreatedBy(createdBy);
        return this;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public Instant getCreatedAt() {
        return this.createdAt;
    }

    public MaterialRequisition createdAt(Instant createdAt) {
        this.setCreatedAt(createdAt);
        return this;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getUpdatedBy() {
        return this.updatedBy;
    }

    public MaterialRequisition updatedBy(String updatedBy) {
        this.setUpdatedBy(updatedBy);
        return this;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Instant getUpdatedAt() {
        return this.updatedAt;
    }

    public MaterialRequisition updatedAt(Instant updatedAt) {
        this.setUpdatedAt(updatedAt);
        return this;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getDeletedBy() {
        return this.deletedBy;
    }

    public MaterialRequisition deletedBy(String deletedBy) {
        this.setDeletedBy(deletedBy);
        return this;
    }

    public void setDeletedBy(String deletedBy) {
        this.deletedBy = deletedBy;
    }

    public Instant getDeletedAt() {
        return this.deletedAt;
    }

    public MaterialRequisition deletedAt(Instant deletedAt) {
        this.setDeletedAt(deletedAt);
        return this;
    }

    public void setDeletedAt(Instant deletedAt) {
        this.deletedAt = deletedAt;
    }

    public Instant getRejectedAt() {
        return this.rejectedAt;
    }

    public MaterialRequisition rejectedAt(Instant rejectedAt) {
        this.setRejectedAt(rejectedAt);
        return this;
    }

    public void setRejectedAt(Instant rejectedAt) {
        this.rejectedAt = rejectedAt;
    }

    public String getRejectReason() {
        return this.rejectReason;
    }

    public MaterialRequisition rejectReason(String rejectReason) {
        this.setRejectReason(rejectReason);
        return this;
    }

    public void setRejectReason(String rejectReason) {
        this.rejectReason = rejectReason;
    }

    public Set<MaterialRequisitionItem> getItems() {
        return this.items;
    }

    public void setItems(
        Set<MaterialRequisitionItem> materialRequisitionItems
    ) {
        if (this.items != null) {
            this.items.forEach(i -> i.setMaterialRequisition(null));
        }
        if (materialRequisitionItems != null) {
            materialRequisitionItems.forEach(i ->
                i.setMaterialRequisition(this)
            );
        }
        this.items = materialRequisitionItems;
    }

    public MaterialRequisition items(
        Set<MaterialRequisitionItem> materialRequisitionItems
    ) {
        this.setItems(materialRequisitionItems);
        return this;
    }

    public MaterialRequisition addItems(
        MaterialRequisitionItem materialRequisitionItem
    ) {
        this.items.add(materialRequisitionItem);
        materialRequisitionItem.setMaterialRequisition(this);
        return this;
    }

    public MaterialRequisition removeItems(
        MaterialRequisitionItem materialRequisitionItem
    ) {
        this.items.remove(materialRequisitionItem);
        materialRequisitionItem.setMaterialRequisition(null);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof MaterialRequisition)) {
            return false;
        }
        return (
            getId() != null && getId().equals(((MaterialRequisition) o).getId())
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
        return "MaterialRequisition{" +
            "id=" + getId() +
            ", requestCode='" + getRequestCode() + "'" +
            ", docEntry=" + getDocEntry() +
            ", docNum=" + getDocNum() +
            ", docType='" + getDocType() + "'" +
            ", canceled='" + getCanceled() + "'" +
            ", objType='" + getObjType() + "'" +
            ", docDate='" + getDocDate() + "'" +
            ", docDueDate='" + getDocDueDate() + "'" +
            ", taxDate='" + getTaxDate() + "'" +
            ", docCur='" + getDocCur() + "'" +
            ", docTotal=" + getDocTotal() +
            ", docTotalSy=" + getDocTotalSy() +
            ", max1099=" + getMax1099() +
            ", ref1='" + getRef1() + "'" +
            ", jrnlMemo='" + getJrnlMemo() + "'" +
            ", docTime=" + getDocTime() +
            ", filler='" + getFiller() + "'" +
            ", fromWhsCode='" + getFromWhsCode() + "'" +
            ", toWhsCode='" + getToWhsCode() + "'" +
            ", uPurNvGiao='" + getuPurNvGiao() + "'" +
            ", uPurNvNhan='" + getuPurNvNhan() + "'" +
            ", itemCount=" + getItemCount() +
            ", totalQuantity=" + getTotalQuantity() +
            ", userSign=" + getUserSign() +
            ", stationId=" + getStationId() +
            ", createDate='" + getCreateDate() + "'" +
            ", createTs=" + getCreateTs() +
            ", updateDate='" + getUpdateDate() + "'" +
            ", updateTs=" + getUpdateTs() +
            ", source='" + getSource() + "'" +
            ", approverScenarioId=" + getApproverScenarioId() +
            ", approver='" + getApprover() + "'" +
            ", description='" + getDescription() + "'" +
            ", status='" + getStatus() + "'" +
            ", createdBy='" + getCreatedBy() + "'" +
            ", createdAt='" + getCreatedAt() + "'" +
            ", updatedBy='" + getUpdatedBy() + "'" +
            ", updatedAt='" + getUpdatedAt() + "'" +
            ", deletedBy='" + getDeletedBy() + "'" +
            ", deletedAt='" + getDeletedAt() + "'" +
            ", rejectedAt='" + getRejectedAt() + "'" +
            ", rejectReason='" + getRejectReason() + "'" +
            "}";
    }
}

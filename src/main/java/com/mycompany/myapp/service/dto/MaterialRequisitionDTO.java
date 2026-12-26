package com.mycompany.myapp.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link com.mycompany.myapp.domain.MaterialRequisition} entity.
 */
@Schema(
    description = "Yeu cau linh vat tu (header, theo cau truc OWTQ cua SAP B1)"
)
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisitionDTO implements Serializable {

    private Long id;

    @Size(max = 50)
    private String requestCode;

    private Integer docEntry;

    private Integer docNum;

    @Size(max = 10)
    private String docType;

    @Size(max = 1)
    @Pattern(regexp = "^[YN]$")
    private String canceled;

    @Size(max = 20)
    private String objType;

    private LocalDate docDate;

    private LocalDate docDueDate;

    private LocalDate taxDate;

    @Size(max = 3)
    private String docCur;

    private BigDecimal docTotal;

    private BigDecimal docTotalSy;

    private BigDecimal max1099;

    @Size(max = 100)
    private String ref1;

    @Size(max = 255)
    private String jrnlMemo;

    private Integer docTime;

    @Size(max = 20)
    private String filler;

    @Size(max = 20)
    private String fromWhsCode;

    @Size(max = 20)
    private String toWhsCode;

    @Size(max = 100)
    private String uPurNvGiao;

    @Size(max = 100)
    private String uPurNvNhan;

    private Integer itemCount;

    private Integer totalQuantity;

    private Integer userSign;

    private Integer stationId;

    private LocalDate createDate;

    private Integer createTs;

    private LocalDate updateDate;

    private Integer updateTs;

    @Size(max = 50)
    private String source;

    private Integer approverScenarioId;

    @Size(max = 50)
    private String approver;

    @Size(max = 255)
    private String description;

    @Size(max = 50)
    private String status;

    @Size(max = 50)
    private String createdBy;

    private Instant createdAt;

    @Size(max = 50)
    private String updatedBy;

    private Instant updatedAt;

    @Size(max = 50)
    private String deletedBy;

    private Instant deletedAt;

    /** Thoi gian tu choi */
    private Instant rejectedAt;

    /** Ly do tu choi */
    @Size(max = 500)
    private String rejectReason;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRequestCode() {
        return requestCode;
    }

    public void setRequestCode(String requestCode) {
        this.requestCode = requestCode;
    }

    public Integer getDocEntry() {
        return docEntry;
    }

    public void setDocEntry(Integer docEntry) {
        this.docEntry = docEntry;
    }

    public Integer getDocNum() {
        return docNum;
    }

    public void setDocNum(Integer docNum) {
        this.docNum = docNum;
    }

    public String getDocType() {
        return docType;
    }

    public void setDocType(String docType) {
        this.docType = docType;
    }

    public String getCanceled() {
        return canceled;
    }

    public void setCanceled(String canceled) {
        this.canceled = canceled;
    }

    public String getObjType() {
        return objType;
    }

    public void setObjType(String objType) {
        this.objType = objType;
    }

    public LocalDate getDocDate() {
        return docDate;
    }

    public void setDocDate(LocalDate docDate) {
        this.docDate = docDate;
    }

    public LocalDate getDocDueDate() {
        return docDueDate;
    }

    public void setDocDueDate(LocalDate docDueDate) {
        this.docDueDate = docDueDate;
    }

    public LocalDate getTaxDate() {
        return taxDate;
    }

    public void setTaxDate(LocalDate taxDate) {
        this.taxDate = taxDate;
    }

    public String getDocCur() {
        return docCur;
    }

    public void setDocCur(String docCur) {
        this.docCur = docCur;
    }

    public BigDecimal getDocTotal() {
        return docTotal;
    }

    public void setDocTotal(BigDecimal docTotal) {
        this.docTotal = docTotal;
    }

    public BigDecimal getDocTotalSy() {
        return docTotalSy;
    }

    public void setDocTotalSy(BigDecimal docTotalSy) {
        this.docTotalSy = docTotalSy;
    }

    public BigDecimal getMax1099() {
        return max1099;
    }

    public void setMax1099(BigDecimal max1099) {
        this.max1099 = max1099;
    }

    public String getRef1() {
        return ref1;
    }

    public void setRef1(String ref1) {
        this.ref1 = ref1;
    }

    public String getJrnlMemo() {
        return jrnlMemo;
    }

    public void setJrnlMemo(String jrnlMemo) {
        this.jrnlMemo = jrnlMemo;
    }

    public Integer getDocTime() {
        return docTime;
    }

    public void setDocTime(Integer docTime) {
        this.docTime = docTime;
    }

    public String getFiller() {
        return filler;
    }

    public void setFiller(String filler) {
        this.filler = filler;
    }

    public String getFromWhsCode() {
        return fromWhsCode;
    }

    public void setFromWhsCode(String fromWhsCode) {
        this.fromWhsCode = fromWhsCode;
    }

    public String getToWhsCode() {
        return toWhsCode;
    }

    public void setToWhsCode(String toWhsCode) {
        this.toWhsCode = toWhsCode;
    }

    public String getuPurNvGiao() {
        return uPurNvGiao;
    }

    public void setuPurNvGiao(String uPurNvGiao) {
        this.uPurNvGiao = uPurNvGiao;
    }

    public String getuPurNvNhan() {
        return uPurNvNhan;
    }

    public void setuPurNvNhan(String uPurNvNhan) {
        this.uPurNvNhan = uPurNvNhan;
    }

    public Integer getItemCount() {
        return itemCount;
    }

    public void setItemCount(Integer itemCount) {
        this.itemCount = itemCount;
    }

    public Integer getTotalQuantity() {
        return totalQuantity;
    }

    public void setTotalQuantity(Integer totalQuantity) {
        this.totalQuantity = totalQuantity;
    }

    public Integer getUserSign() {
        return userSign;
    }

    public void setUserSign(Integer userSign) {
        this.userSign = userSign;
    }

    public Integer getStationId() {
        return stationId;
    }

    public void setStationId(Integer stationId) {
        this.stationId = stationId;
    }

    public LocalDate getCreateDate() {
        return createDate;
    }

    public void setCreateDate(LocalDate createDate) {
        this.createDate = createDate;
    }

    public Integer getCreateTs() {
        return createTs;
    }

    public void setCreateTs(Integer createTs) {
        this.createTs = createTs;
    }

    public LocalDate getUpdateDate() {
        return updateDate;
    }

    public void setUpdateDate(LocalDate updateDate) {
        this.updateDate = updateDate;
    }

    public Integer getUpdateTs() {
        return updateTs;
    }

    public void setUpdateTs(Integer updateTs) {
        this.updateTs = updateTs;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public Integer getApproverScenarioId() {
        return approverScenarioId;
    }

    public void setApproverScenarioId(Integer approverScenarioId) {
        this.approverScenarioId = approverScenarioId;
    }

    public String getApprover() {
        return approver;
    }

    public void setApprover(String approver) {
        this.approver = approver;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getDeletedBy() {
        return deletedBy;
    }

    public void setDeletedBy(String deletedBy) {
        this.deletedBy = deletedBy;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }

    public void setDeletedAt(Instant deletedAt) {
        this.deletedAt = deletedAt;
    }

    public Instant getRejectedAt() {
        return rejectedAt;
    }

    public void setRejectedAt(Instant rejectedAt) {
        this.rejectedAt = rejectedAt;
    }

    public String getRejectReason() {
        return rejectReason;
    }

    public void setRejectReason(String rejectReason) {
        this.rejectReason = rejectReason;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof MaterialRequisitionDTO)) {
            return false;
        }

        MaterialRequisitionDTO materialRequisitionDTO =
            (MaterialRequisitionDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, materialRequisitionDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "MaterialRequisitionDTO{" +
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

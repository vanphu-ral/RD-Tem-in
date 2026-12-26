package com.mycompany.myapp.service.criteria;

import java.io.Serializable;
import java.util.Objects;
import java.util.Optional;
import org.springdoc.api.annotations.ParameterObject;
import tech.jhipster.service.Criteria;
import tech.jhipster.service.filter.*;

/**
 * Criteria class for the {@link com.mycompany.myapp.domain.MaterialRequisition} entity. This class is used
 * in {@link com.mycompany.myapp.web.rest.MaterialRequisitionResource} to receive all the possible filtering options from
 * the Http GET request parameters.
 * For example the following could be a valid request:
 * {@code /material-requisitions?id.greaterThan=5&attr1.contains=something&attr2.specified=false}
 * As Spring is unable to properly convert the types, unless specific {@link Filter} class are used, we need to use
 * fix type specific filters.
 */
@ParameterObject
@SuppressWarnings("common-java:DuplicatedBlocks")
public class MaterialRequisitionCriteria implements Serializable, Criteria {

    private static final long serialVersionUID = 1L;

    private LongFilter id;

    private StringFilter requestCode;

    private IntegerFilter docEntry;

    private IntegerFilter docNum;

    private StringFilter docType;

    private StringFilter canceled;

    private StringFilter objType;

    private LocalDateFilter docDate;

    private LocalDateFilter docDueDate;

    private LocalDateFilter taxDate;

    private StringFilter docCur;

    private BigDecimalFilter docTotal;

    private BigDecimalFilter docTotalSy;

    private BigDecimalFilter max1099;

    private StringFilter ref1;

    private StringFilter jrnlMemo;

    private IntegerFilter docTime;

    private StringFilter filler;

    private StringFilter fromWhsCode;

    /** Kho xuat HOAC kho nhan khop */
    private StringFilter whsCode;

    private StringFilter toWhsCode;

    private StringFilter uPurNvGiao;

    private StringFilter uPurNvNhan;

    private IntegerFilter itemCount;

    private IntegerFilter totalQuantity;

    private IntegerFilter userSign;

    private IntegerFilter stationId;

    private LocalDateFilter createDate;

    private IntegerFilter createTs;

    private LocalDateFilter updateDate;

    private IntegerFilter updateTs;

    private StringFilter source;

    private IntegerFilter approverScenarioId;

    private StringFilter approver;

    private StringFilter description;

    private StringFilter status;

    private StringFilter createdBy;

    private InstantFilter createdAt;

    private StringFilter updatedBy;

    private InstantFilter updatedAt;

    private StringFilter deletedBy;

    private InstantFilter deletedAt;

    private InstantFilter rejectedAt;

    private StringFilter rejectReason;

    private LongFilter itemsId;

    private Boolean distinct;

    public MaterialRequisitionCriteria() {}

    public MaterialRequisitionCriteria(MaterialRequisitionCriteria other) {
        this.id = other.optionalId().map(LongFilter::copy).orElse(null);
        this.requestCode = other
            .optionalRequestCode()
            .map(StringFilter::copy)
            .orElse(null);
        this.docEntry = other
            .optionalDocEntry()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.docNum = other
            .optionalDocNum()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.docType = other
            .optionalDocType()
            .map(StringFilter::copy)
            .orElse(null);
        this.canceled = other
            .optionalCanceled()
            .map(StringFilter::copy)
            .orElse(null);
        this.objType = other
            .optionalObjType()
            .map(StringFilter::copy)
            .orElse(null);
        this.docDate = other
            .optionalDocDate()
            .map(LocalDateFilter::copy)
            .orElse(null);
        this.docDueDate = other
            .optionalDocDueDate()
            .map(LocalDateFilter::copy)
            .orElse(null);
        this.taxDate = other
            .optionalTaxDate()
            .map(LocalDateFilter::copy)
            .orElse(null);
        this.docCur = other
            .optionalDocCur()
            .map(StringFilter::copy)
            .orElse(null);
        this.docTotal = other
            .optionalDocTotal()
            .map(BigDecimalFilter::copy)
            .orElse(null);
        this.docTotalSy = other
            .optionalDocTotalSy()
            .map(BigDecimalFilter::copy)
            .orElse(null);
        this.max1099 = other
            .optionalMax1099()
            .map(BigDecimalFilter::copy)
            .orElse(null);
        this.ref1 = other.optionalRef1().map(StringFilter::copy).orElse(null);
        this.jrnlMemo = other
            .optionalJrnlMemo()
            .map(StringFilter::copy)
            .orElse(null);
        this.docTime = other
            .optionalDocTime()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.filler = other
            .optionalFiller()
            .map(StringFilter::copy)
            .orElse(null);
        this.whsCode = other
            .optionalWhsCode()
            .map(StringFilter::copy)
            .orElse(null);
        this.fromWhsCode = other
            .optionalFromWhsCode()
            .map(StringFilter::copy)
            .orElse(null);
        this.toWhsCode = other
            .optionalToWhsCode()
            .map(StringFilter::copy)
            .orElse(null);
        this.uPurNvGiao = other
            .optionaluPurNvGiao()
            .map(StringFilter::copy)
            .orElse(null);
        this.uPurNvNhan = other
            .optionaluPurNvNhan()
            .map(StringFilter::copy)
            .orElse(null);
        this.itemCount = other
            .optionalItemCount()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.totalQuantity = other
            .optionalTotalQuantity()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.userSign = other
            .optionalUserSign()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.stationId = other
            .optionalStationId()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.createDate = other
            .optionalCreateDate()
            .map(LocalDateFilter::copy)
            .orElse(null);
        this.createTs = other
            .optionalCreateTs()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.updateDate = other
            .optionalUpdateDate()
            .map(LocalDateFilter::copy)
            .orElse(null);
        this.updateTs = other
            .optionalUpdateTs()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.source = other
            .optionalSource()
            .map(StringFilter::copy)
            .orElse(null);
        this.approverScenarioId = other
            .optionalApproverScenarioId()
            .map(IntegerFilter::copy)
            .orElse(null);
        this.approver = other
            .optionalApprover()
            .map(StringFilter::copy)
            .orElse(null);
        this.description = other
            .optionalDescription()
            .map(StringFilter::copy)
            .orElse(null);
        this.status = other
            .optionalStatus()
            .map(StringFilter::copy)
            .orElse(null);
        this.createdBy = other
            .optionalCreatedBy()
            .map(StringFilter::copy)
            .orElse(null);
        this.createdAt = other
            .optionalCreatedAt()
            .map(InstantFilter::copy)
            .orElse(null);
        this.updatedBy = other
            .optionalUpdatedBy()
            .map(StringFilter::copy)
            .orElse(null);
        this.updatedAt = other
            .optionalUpdatedAt()
            .map(InstantFilter::copy)
            .orElse(null);
        this.deletedBy = other
            .optionalDeletedBy()
            .map(StringFilter::copy)
            .orElse(null);
        this.deletedAt = other
            .optionalDeletedAt()
            .map(InstantFilter::copy)
            .orElse(null);
        this.rejectedAt = other
            .optionalRejectedAt()
            .map(InstantFilter::copy)
            .orElse(null);
        this.rejectReason = other
            .optionalRejectReason()
            .map(StringFilter::copy)
            .orElse(null);
        this.itemsId = other
            .optionalItemsId()
            .map(LongFilter::copy)
            .orElse(null);
        this.distinct = other.distinct;
    }

    @Override
    public MaterialRequisitionCriteria copy() {
        return new MaterialRequisitionCriteria(this);
    }

    public LongFilter getId() {
        return id;
    }

    public Optional<LongFilter> optionalId() {
        return Optional.ofNullable(id);
    }

    public LongFilter id() {
        if (id == null) {
            setId(new LongFilter());
        }
        return id;
    }

    public void setId(LongFilter id) {
        this.id = id;
    }

    public StringFilter getRequestCode() {
        return requestCode;
    }

    public Optional<StringFilter> optionalRequestCode() {
        return Optional.ofNullable(requestCode);
    }

    public StringFilter requestCode() {
        if (requestCode == null) {
            setRequestCode(new StringFilter());
        }
        return requestCode;
    }

    public void setRequestCode(StringFilter requestCode) {
        this.requestCode = requestCode;
    }

    public IntegerFilter getDocEntry() {
        return docEntry;
    }

    public Optional<IntegerFilter> optionalDocEntry() {
        return Optional.ofNullable(docEntry);
    }

    public IntegerFilter docEntry() {
        if (docEntry == null) {
            setDocEntry(new IntegerFilter());
        }
        return docEntry;
    }

    public void setDocEntry(IntegerFilter docEntry) {
        this.docEntry = docEntry;
    }

    public IntegerFilter getDocNum() {
        return docNum;
    }

    public Optional<IntegerFilter> optionalDocNum() {
        return Optional.ofNullable(docNum);
    }

    public IntegerFilter docNum() {
        if (docNum == null) {
            setDocNum(new IntegerFilter());
        }
        return docNum;
    }

    public void setDocNum(IntegerFilter docNum) {
        this.docNum = docNum;
    }

    public StringFilter getDocType() {
        return docType;
    }

    public Optional<StringFilter> optionalDocType() {
        return Optional.ofNullable(docType);
    }

    public StringFilter docType() {
        if (docType == null) {
            setDocType(new StringFilter());
        }
        return docType;
    }

    public void setDocType(StringFilter docType) {
        this.docType = docType;
    }

    public StringFilter getCanceled() {
        return canceled;
    }

    public Optional<StringFilter> optionalCanceled() {
        return Optional.ofNullable(canceled);
    }

    public StringFilter canceled() {
        if (canceled == null) {
            setCanceled(new StringFilter());
        }
        return canceled;
    }

    public void setCanceled(StringFilter canceled) {
        this.canceled = canceled;
    }

    public StringFilter getObjType() {
        return objType;
    }

    public Optional<StringFilter> optionalObjType() {
        return Optional.ofNullable(objType);
    }

    public StringFilter objType() {
        if (objType == null) {
            setObjType(new StringFilter());
        }
        return objType;
    }

    public void setObjType(StringFilter objType) {
        this.objType = objType;
    }

    public LocalDateFilter getDocDate() {
        return docDate;
    }

    public Optional<LocalDateFilter> optionalDocDate() {
        return Optional.ofNullable(docDate);
    }

    public LocalDateFilter docDate() {
        if (docDate == null) {
            setDocDate(new LocalDateFilter());
        }
        return docDate;
    }

    public void setDocDate(LocalDateFilter docDate) {
        this.docDate = docDate;
    }

    public LocalDateFilter getDocDueDate() {
        return docDueDate;
    }

    public Optional<LocalDateFilter> optionalDocDueDate() {
        return Optional.ofNullable(docDueDate);
    }

    public LocalDateFilter docDueDate() {
        if (docDueDate == null) {
            setDocDueDate(new LocalDateFilter());
        }
        return docDueDate;
    }

    public void setDocDueDate(LocalDateFilter docDueDate) {
        this.docDueDate = docDueDate;
    }

    public LocalDateFilter getTaxDate() {
        return taxDate;
    }

    public Optional<LocalDateFilter> optionalTaxDate() {
        return Optional.ofNullable(taxDate);
    }

    public LocalDateFilter taxDate() {
        if (taxDate == null) {
            setTaxDate(new LocalDateFilter());
        }
        return taxDate;
    }

    public void setTaxDate(LocalDateFilter taxDate) {
        this.taxDate = taxDate;
    }

    public StringFilter getDocCur() {
        return docCur;
    }

    public Optional<StringFilter> optionalDocCur() {
        return Optional.ofNullable(docCur);
    }

    public StringFilter docCur() {
        if (docCur == null) {
            setDocCur(new StringFilter());
        }
        return docCur;
    }

    public void setDocCur(StringFilter docCur) {
        this.docCur = docCur;
    }

    public BigDecimalFilter getDocTotal() {
        return docTotal;
    }

    public Optional<BigDecimalFilter> optionalDocTotal() {
        return Optional.ofNullable(docTotal);
    }

    public BigDecimalFilter docTotal() {
        if (docTotal == null) {
            setDocTotal(new BigDecimalFilter());
        }
        return docTotal;
    }

    public void setDocTotal(BigDecimalFilter docTotal) {
        this.docTotal = docTotal;
    }

    public BigDecimalFilter getDocTotalSy() {
        return docTotalSy;
    }

    public Optional<BigDecimalFilter> optionalDocTotalSy() {
        return Optional.ofNullable(docTotalSy);
    }

    public BigDecimalFilter docTotalSy() {
        if (docTotalSy == null) {
            setDocTotalSy(new BigDecimalFilter());
        }
        return docTotalSy;
    }

    public void setDocTotalSy(BigDecimalFilter docTotalSy) {
        this.docTotalSy = docTotalSy;
    }

    public BigDecimalFilter getMax1099() {
        return max1099;
    }

    public Optional<BigDecimalFilter> optionalMax1099() {
        return Optional.ofNullable(max1099);
    }

    public BigDecimalFilter max1099() {
        if (max1099 == null) {
            setMax1099(new BigDecimalFilter());
        }
        return max1099;
    }

    public void setMax1099(BigDecimalFilter max1099) {
        this.max1099 = max1099;
    }

    public StringFilter getRef1() {
        return ref1;
    }

    public Optional<StringFilter> optionalRef1() {
        return Optional.ofNullable(ref1);
    }

    public StringFilter ref1() {
        if (ref1 == null) {
            setRef1(new StringFilter());
        }
        return ref1;
    }

    public void setRef1(StringFilter ref1) {
        this.ref1 = ref1;
    }

    public StringFilter getJrnlMemo() {
        return jrnlMemo;
    }

    public Optional<StringFilter> optionalJrnlMemo() {
        return Optional.ofNullable(jrnlMemo);
    }

    public StringFilter jrnlMemo() {
        if (jrnlMemo == null) {
            setJrnlMemo(new StringFilter());
        }
        return jrnlMemo;
    }

    public void setJrnlMemo(StringFilter jrnlMemo) {
        this.jrnlMemo = jrnlMemo;
    }

    public IntegerFilter getDocTime() {
        return docTime;
    }

    public Optional<IntegerFilter> optionalDocTime() {
        return Optional.ofNullable(docTime);
    }

    public IntegerFilter docTime() {
        if (docTime == null) {
            setDocTime(new IntegerFilter());
        }
        return docTime;
    }

    public void setDocTime(IntegerFilter docTime) {
        this.docTime = docTime;
    }

    public StringFilter getFiller() {
        return filler;
    }

    public Optional<StringFilter> optionalFiller() {
        return Optional.ofNullable(filler);
    }

    public StringFilter filler() {
        if (filler == null) {
            setFiller(new StringFilter());
        }
        return filler;
    }

    public void setFiller(StringFilter filler) {
        this.filler = filler;
    }

    public StringFilter getWhsCode() {
        return whsCode;
    }

    public Optional<StringFilter> optionalWhsCode() {
        return Optional.ofNullable(whsCode);
    }

    public void setWhsCode(StringFilter whsCode) {
        this.whsCode = whsCode;
    }

    public StringFilter getFromWhsCode() {
        return fromWhsCode;
    }

    public Optional<StringFilter> optionalFromWhsCode() {
        return Optional.ofNullable(fromWhsCode);
    }

    public StringFilter fromWhsCode() {
        if (fromWhsCode == null) {
            setFromWhsCode(new StringFilter());
        }
        return fromWhsCode;
    }

    public void setFromWhsCode(StringFilter fromWhsCode) {
        this.fromWhsCode = fromWhsCode;
    }

    public StringFilter getToWhsCode() {
        return toWhsCode;
    }

    public Optional<StringFilter> optionalToWhsCode() {
        return Optional.ofNullable(toWhsCode);
    }

    public StringFilter toWhsCode() {
        if (toWhsCode == null) {
            setToWhsCode(new StringFilter());
        }
        return toWhsCode;
    }

    public void setToWhsCode(StringFilter toWhsCode) {
        this.toWhsCode = toWhsCode;
    }

    public StringFilter getuPurNvGiao() {
        return uPurNvGiao;
    }

    public Optional<StringFilter> optionaluPurNvGiao() {
        return Optional.ofNullable(uPurNvGiao);
    }

    public StringFilter uPurNvGiao() {
        if (uPurNvGiao == null) {
            setuPurNvGiao(new StringFilter());
        }
        return uPurNvGiao;
    }

    public void setuPurNvGiao(StringFilter uPurNvGiao) {
        this.uPurNvGiao = uPurNvGiao;
    }

    public StringFilter getuPurNvNhan() {
        return uPurNvNhan;
    }

    public Optional<StringFilter> optionaluPurNvNhan() {
        return Optional.ofNullable(uPurNvNhan);
    }

    public StringFilter uPurNvNhan() {
        if (uPurNvNhan == null) {
            setuPurNvNhan(new StringFilter());
        }
        return uPurNvNhan;
    }

    public void setuPurNvNhan(StringFilter uPurNvNhan) {
        this.uPurNvNhan = uPurNvNhan;
    }

    public IntegerFilter getItemCount() {
        return itemCount;
    }

    public Optional<IntegerFilter> optionalItemCount() {
        return Optional.ofNullable(itemCount);
    }

    public IntegerFilter itemCount() {
        if (itemCount == null) {
            setItemCount(new IntegerFilter());
        }
        return itemCount;
    }

    public void setItemCount(IntegerFilter itemCount) {
        this.itemCount = itemCount;
    }

    public IntegerFilter getTotalQuantity() {
        return totalQuantity;
    }

    public Optional<IntegerFilter> optionalTotalQuantity() {
        return Optional.ofNullable(totalQuantity);
    }

    public IntegerFilter totalQuantity() {
        if (totalQuantity == null) {
            setTotalQuantity(new IntegerFilter());
        }
        return totalQuantity;
    }

    public void setTotalQuantity(IntegerFilter totalQuantity) {
        this.totalQuantity = totalQuantity;
    }

    public IntegerFilter getUserSign() {
        return userSign;
    }

    public Optional<IntegerFilter> optionalUserSign() {
        return Optional.ofNullable(userSign);
    }

    public IntegerFilter userSign() {
        if (userSign == null) {
            setUserSign(new IntegerFilter());
        }
        return userSign;
    }

    public void setUserSign(IntegerFilter userSign) {
        this.userSign = userSign;
    }

    public IntegerFilter getStationId() {
        return stationId;
    }

    public Optional<IntegerFilter> optionalStationId() {
        return Optional.ofNullable(stationId);
    }

    public IntegerFilter stationId() {
        if (stationId == null) {
            setStationId(new IntegerFilter());
        }
        return stationId;
    }

    public void setStationId(IntegerFilter stationId) {
        this.stationId = stationId;
    }

    public LocalDateFilter getCreateDate() {
        return createDate;
    }

    public Optional<LocalDateFilter> optionalCreateDate() {
        return Optional.ofNullable(createDate);
    }

    public LocalDateFilter createDate() {
        if (createDate == null) {
            setCreateDate(new LocalDateFilter());
        }
        return createDate;
    }

    public void setCreateDate(LocalDateFilter createDate) {
        this.createDate = createDate;
    }

    public IntegerFilter getCreateTs() {
        return createTs;
    }

    public Optional<IntegerFilter> optionalCreateTs() {
        return Optional.ofNullable(createTs);
    }

    public IntegerFilter createTs() {
        if (createTs == null) {
            setCreateTs(new IntegerFilter());
        }
        return createTs;
    }

    public void setCreateTs(IntegerFilter createTs) {
        this.createTs = createTs;
    }

    public LocalDateFilter getUpdateDate() {
        return updateDate;
    }

    public Optional<LocalDateFilter> optionalUpdateDate() {
        return Optional.ofNullable(updateDate);
    }

    public LocalDateFilter updateDate() {
        if (updateDate == null) {
            setUpdateDate(new LocalDateFilter());
        }
        return updateDate;
    }

    public void setUpdateDate(LocalDateFilter updateDate) {
        this.updateDate = updateDate;
    }

    public IntegerFilter getUpdateTs() {
        return updateTs;
    }

    public Optional<IntegerFilter> optionalUpdateTs() {
        return Optional.ofNullable(updateTs);
    }

    public IntegerFilter updateTs() {
        if (updateTs == null) {
            setUpdateTs(new IntegerFilter());
        }
        return updateTs;
    }

    public void setUpdateTs(IntegerFilter updateTs) {
        this.updateTs = updateTs;
    }

    public StringFilter getSource() {
        return source;
    }

    public Optional<StringFilter> optionalSource() {
        return Optional.ofNullable(source);
    }

    public StringFilter source() {
        if (source == null) {
            setSource(new StringFilter());
        }
        return source;
    }

    public void setSource(StringFilter source) {
        this.source = source;
    }

    public IntegerFilter getApproverScenarioId() {
        return approverScenarioId;
    }

    public Optional<IntegerFilter> optionalApproverScenarioId() {
        return Optional.ofNullable(approverScenarioId);
    }

    public IntegerFilter approverScenarioId() {
        if (approverScenarioId == null) {
            setApproverScenarioId(new IntegerFilter());
        }
        return approverScenarioId;
    }

    public void setApproverScenarioId(IntegerFilter approverScenarioId) {
        this.approverScenarioId = approverScenarioId;
    }

    public StringFilter getApprover() {
        return approver;
    }

    public Optional<StringFilter> optionalApprover() {
        return Optional.ofNullable(approver);
    }

    public StringFilter approver() {
        if (approver == null) {
            setApprover(new StringFilter());
        }
        return approver;
    }

    public void setApprover(StringFilter approver) {
        this.approver = approver;
    }

    public StringFilter getDescription() {
        return description;
    }

    public Optional<StringFilter> optionalDescription() {
        return Optional.ofNullable(description);
    }

    public StringFilter description() {
        if (description == null) {
            setDescription(new StringFilter());
        }
        return description;
    }

    public void setDescription(StringFilter description) {
        this.description = description;
    }

    public StringFilter getStatus() {
        return status;
    }

    public Optional<StringFilter> optionalStatus() {
        return Optional.ofNullable(status);
    }

    public StringFilter status() {
        if (status == null) {
            setStatus(new StringFilter());
        }
        return status;
    }

    public void setStatus(StringFilter status) {
        this.status = status;
    }

    public StringFilter getCreatedBy() {
        return createdBy;
    }

    public Optional<StringFilter> optionalCreatedBy() {
        return Optional.ofNullable(createdBy);
    }

    public StringFilter createdBy() {
        if (createdBy == null) {
            setCreatedBy(new StringFilter());
        }
        return createdBy;
    }

    public void setCreatedBy(StringFilter createdBy) {
        this.createdBy = createdBy;
    }

    public InstantFilter getCreatedAt() {
        return createdAt;
    }

    public Optional<InstantFilter> optionalCreatedAt() {
        return Optional.ofNullable(createdAt);
    }

    public InstantFilter createdAt() {
        if (createdAt == null) {
            setCreatedAt(new InstantFilter());
        }
        return createdAt;
    }

    public void setCreatedAt(InstantFilter createdAt) {
        this.createdAt = createdAt;
    }

    public StringFilter getUpdatedBy() {
        return updatedBy;
    }

    public Optional<StringFilter> optionalUpdatedBy() {
        return Optional.ofNullable(updatedBy);
    }

    public StringFilter updatedBy() {
        if (updatedBy == null) {
            setUpdatedBy(new StringFilter());
        }
        return updatedBy;
    }

    public void setUpdatedBy(StringFilter updatedBy) {
        this.updatedBy = updatedBy;
    }

    public InstantFilter getUpdatedAt() {
        return updatedAt;
    }

    public Optional<InstantFilter> optionalUpdatedAt() {
        return Optional.ofNullable(updatedAt);
    }

    public InstantFilter updatedAt() {
        if (updatedAt == null) {
            setUpdatedAt(new InstantFilter());
        }
        return updatedAt;
    }

    public void setUpdatedAt(InstantFilter updatedAt) {
        this.updatedAt = updatedAt;
    }

    public StringFilter getDeletedBy() {
        return deletedBy;
    }

    public Optional<StringFilter> optionalDeletedBy() {
        return Optional.ofNullable(deletedBy);
    }

    public StringFilter deletedBy() {
        if (deletedBy == null) {
            setDeletedBy(new StringFilter());
        }
        return deletedBy;
    }

    public void setDeletedBy(StringFilter deletedBy) {
        this.deletedBy = deletedBy;
    }

    public InstantFilter getDeletedAt() {
        return deletedAt;
    }

    public Optional<InstantFilter> optionalDeletedAt() {
        return Optional.ofNullable(deletedAt);
    }

    public InstantFilter deletedAt() {
        if (deletedAt == null) {
            setDeletedAt(new InstantFilter());
        }
        return deletedAt;
    }

    public void setDeletedAt(InstantFilter deletedAt) {
        this.deletedAt = deletedAt;
    }

    public InstantFilter getRejectedAt() {
        return rejectedAt;
    }

    public Optional<InstantFilter> optionalRejectedAt() {
        return Optional.ofNullable(rejectedAt);
    }

    public InstantFilter rejectedAt() {
        if (rejectedAt == null) {
            setRejectedAt(new InstantFilter());
        }
        return rejectedAt;
    }

    public void setRejectedAt(InstantFilter rejectedAt) {
        this.rejectedAt = rejectedAt;
    }

    public StringFilter getRejectReason() {
        return rejectReason;
    }

    public Optional<StringFilter> optionalRejectReason() {
        return Optional.ofNullable(rejectReason);
    }

    public StringFilter rejectReason() {
        if (rejectReason == null) {
            setRejectReason(new StringFilter());
        }
        return rejectReason;
    }

    public void setRejectReason(StringFilter rejectReason) {
        this.rejectReason = rejectReason;
    }

    public LongFilter getItemsId() {
        return itemsId;
    }

    public Optional<LongFilter> optionalItemsId() {
        return Optional.ofNullable(itemsId);
    }

    public LongFilter itemsId() {
        if (itemsId == null) {
            setItemsId(new LongFilter());
        }
        return itemsId;
    }

    public void setItemsId(LongFilter itemsId) {
        this.itemsId = itemsId;
    }

    public Boolean getDistinct() {
        return distinct;
    }

    public Optional<Boolean> optionalDistinct() {
        return Optional.ofNullable(distinct);
    }

    public Boolean distinct() {
        if (distinct == null) {
            setDistinct(true);
        }
        return distinct;
    }

    public void setDistinct(Boolean distinct) {
        this.distinct = distinct;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }
        final MaterialRequisitionCriteria that =
            (MaterialRequisitionCriteria) o;
        return (
            Objects.equals(id, that.id) &&
            Objects.equals(requestCode, that.requestCode) &&
            Objects.equals(docEntry, that.docEntry) &&
            Objects.equals(docNum, that.docNum) &&
            Objects.equals(docType, that.docType) &&
            Objects.equals(canceled, that.canceled) &&
            Objects.equals(objType, that.objType) &&
            Objects.equals(docDate, that.docDate) &&
            Objects.equals(docDueDate, that.docDueDate) &&
            Objects.equals(taxDate, that.taxDate) &&
            Objects.equals(docCur, that.docCur) &&
            Objects.equals(docTotal, that.docTotal) &&
            Objects.equals(docTotalSy, that.docTotalSy) &&
            Objects.equals(max1099, that.max1099) &&
            Objects.equals(ref1, that.ref1) &&
            Objects.equals(jrnlMemo, that.jrnlMemo) &&
            Objects.equals(docTime, that.docTime) &&
            Objects.equals(filler, that.filler) &&
            Objects.equals(whsCode, that.whsCode) &&
            Objects.equals(fromWhsCode, that.fromWhsCode) &&
            Objects.equals(toWhsCode, that.toWhsCode) &&
            Objects.equals(uPurNvGiao, that.uPurNvGiao) &&
            Objects.equals(uPurNvNhan, that.uPurNvNhan) &&
            Objects.equals(itemCount, that.itemCount) &&
            Objects.equals(totalQuantity, that.totalQuantity) &&
            Objects.equals(userSign, that.userSign) &&
            Objects.equals(stationId, that.stationId) &&
            Objects.equals(createDate, that.createDate) &&
            Objects.equals(createTs, that.createTs) &&
            Objects.equals(updateDate, that.updateDate) &&
            Objects.equals(updateTs, that.updateTs) &&
            Objects.equals(source, that.source) &&
            Objects.equals(approverScenarioId, that.approverScenarioId) &&
            Objects.equals(approver, that.approver) &&
            Objects.equals(description, that.description) &&
            Objects.equals(status, that.status) &&
            Objects.equals(createdBy, that.createdBy) &&
            Objects.equals(createdAt, that.createdAt) &&
            Objects.equals(updatedBy, that.updatedBy) &&
            Objects.equals(updatedAt, that.updatedAt) &&
            Objects.equals(deletedBy, that.deletedBy) &&
            Objects.equals(deletedAt, that.deletedAt) &&
            Objects.equals(rejectedAt, that.rejectedAt) &&
            Objects.equals(rejectReason, that.rejectReason) &&
            Objects.equals(itemsId, that.itemsId) &&
            Objects.equals(distinct, that.distinct)
        );
    }

    @Override
    public int hashCode() {
        return Objects.hash(
            id,
            requestCode,
            docEntry,
            docNum,
            docType,
            canceled,
            objType,
            docDate,
            docDueDate,
            taxDate,
            docCur,
            docTotal,
            docTotalSy,
            max1099,
            ref1,
            jrnlMemo,
            docTime,
            filler,
            whsCode,
            fromWhsCode,
            toWhsCode,
            uPurNvGiao,
            uPurNvNhan,
            itemCount,
            totalQuantity,
            userSign,
            stationId,
            createDate,
            createTs,
            updateDate,
            updateTs,
            source,
            approverScenarioId,
            approver,
            description,
            status,
            createdBy,
            createdAt,
            updatedBy,
            updatedAt,
            deletedBy,
            deletedAt,
            rejectedAt,
            rejectReason,
            itemsId,
            distinct
        );
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "MaterialRequisitionCriteria{" +
            optionalId().map(f -> "id=" + f + ", ").orElse("") +
            optionalRequestCode().map(f -> "requestCode=" + f + ", ").orElse("") +
            optionalDocEntry().map(f -> "docEntry=" + f + ", ").orElse("") +
            optionalDocNum().map(f -> "docNum=" + f + ", ").orElse("") +
            optionalDocType().map(f -> "docType=" + f + ", ").orElse("") +
            optionalCanceled().map(f -> "canceled=" + f + ", ").orElse("") +
            optionalObjType().map(f -> "objType=" + f + ", ").orElse("") +
            optionalDocDate().map(f -> "docDate=" + f + ", ").orElse("") +
            optionalDocDueDate().map(f -> "docDueDate=" + f + ", ").orElse("") +
            optionalTaxDate().map(f -> "taxDate=" + f + ", ").orElse("") +
            optionalDocCur().map(f -> "docCur=" + f + ", ").orElse("") +
            optionalDocTotal().map(f -> "docTotal=" + f + ", ").orElse("") +
            optionalDocTotalSy().map(f -> "docTotalSy=" + f + ", ").orElse("") +
            optionalMax1099().map(f -> "max1099=" + f + ", ").orElse("") +
            optionalRef1().map(f -> "ref1=" + f + ", ").orElse("") +
            optionalJrnlMemo().map(f -> "jrnlMemo=" + f + ", ").orElse("") +
            optionalDocTime().map(f -> "docTime=" + f + ", ").orElse("") +
            optionalFiller().map(f -> "filler=" + f + ", ").orElse("") +
            optionalWhsCode().map(f -> "whsCode=" + f + ", ").orElse("") +
            optionalFromWhsCode().map(f -> "fromWhsCode=" + f + ", ").orElse("") +
            optionalToWhsCode().map(f -> "toWhsCode=" + f + ", ").orElse("") +
            optionaluPurNvGiao().map(f -> "uPurNvGiao=" + f + ", ").orElse("") +
            optionaluPurNvNhan().map(f -> "uPurNvNhan=" + f + ", ").orElse("") +
            optionalItemCount().map(f -> "itemCount=" + f + ", ").orElse("") +
            optionalTotalQuantity().map(f -> "totalQuantity=" + f + ", ").orElse("") +
            optionalUserSign().map(f -> "userSign=" + f + ", ").orElse("") +
            optionalStationId().map(f -> "stationId=" + f + ", ").orElse("") +
            optionalCreateDate().map(f -> "createDate=" + f + ", ").orElse("") +
            optionalCreateTs().map(f -> "createTs=" + f + ", ").orElse("") +
            optionalUpdateDate().map(f -> "updateDate=" + f + ", ").orElse("") +
            optionalUpdateTs().map(f -> "updateTs=" + f + ", ").orElse("") +
            optionalSource().map(f -> "source=" + f + ", ").orElse("") +
            optionalApproverScenarioId().map(f -> "approverScenarioId=" + f + ", ").orElse("") +
            optionalApprover().map(f -> "approver=" + f + ", ").orElse("") +
            optionalDescription().map(f -> "description=" + f + ", ").orElse("") +
            optionalStatus().map(f -> "status=" + f + ", ").orElse("") +
            optionalCreatedBy().map(f -> "createdBy=" + f + ", ").orElse("") +
            optionalCreatedAt().map(f -> "createdAt=" + f + ", ").orElse("") +
            optionalUpdatedBy().map(f -> "updatedBy=" + f + ", ").orElse("") +
            optionalUpdatedAt().map(f -> "updatedAt=" + f + ", ").orElse("") +
            optionalDeletedBy().map(f -> "deletedBy=" + f + ", ").orElse("") +
            optionalDeletedAt().map(f -> "deletedAt=" + f + ", ").orElse("") +
            optionalRejectedAt().map(f -> "rejectedAt=" + f + ", ").orElse("") +
            optionalRejectReason().map(f -> "rejectReason=" + f + ", ").orElse("") +
            optionalItemsId().map(f -> "itemsId=" + f + ", ").orElse("") +
            optionalDistinct().map(f -> "distinct=" + f + ", ").orElse("") +
        "}";
    }
}

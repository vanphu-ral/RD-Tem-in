package com.mycompany.myapp.service.criteria;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.function.BiFunction;
import java.util.function.Function;
import org.assertj.core.api.Condition;
import org.junit.jupiter.api.Test;

class MaterialRequisitionCriteriaTest {

    @Test
    void newMaterialRequisitionCriteriaHasAllFiltersNullTest() {
        var materialRequisitionCriteria = new MaterialRequisitionCriteria();
        assertThat(materialRequisitionCriteria).is(
            criteriaFiltersAre(filter -> filter == null)
        );
    }

    @Test
    void materialRequisitionCriteriaFluentMethodsCreatesFiltersTest() {
        var materialRequisitionCriteria = new MaterialRequisitionCriteria();

        setAllFilters(materialRequisitionCriteria);

        assertThat(materialRequisitionCriteria).is(
            criteriaFiltersAre(filter -> filter != null)
        );
    }

    @Test
    void materialRequisitionCriteriaCopyCreatesNullFilterTest() {
        var materialRequisitionCriteria = new MaterialRequisitionCriteria();
        var copy = materialRequisitionCriteria.copy();

        assertThat(materialRequisitionCriteria).satisfies(
            criteria ->
                assertThat(criteria).is(
                    copyFiltersAre(copy, (a, b) ->
                        (a == null || a instanceof Boolean)
                            ? a == b
                            : (a != b && a.equals(b))
                    )
                ),
            criteria -> assertThat(criteria).isEqualTo(copy),
            criteria -> assertThat(criteria).hasSameHashCodeAs(copy)
        );

        assertThat(copy).satisfies(
            criteria ->
                assertThat(criteria).is(
                    criteriaFiltersAre(filter -> filter == null)
                ),
            criteria ->
                assertThat(criteria).isEqualTo(materialRequisitionCriteria)
        );
    }

    @Test
    void materialRequisitionCriteriaCopyDuplicatesEveryExistingFilterTest() {
        var materialRequisitionCriteria = new MaterialRequisitionCriteria();
        setAllFilters(materialRequisitionCriteria);

        var copy = materialRequisitionCriteria.copy();

        assertThat(materialRequisitionCriteria).satisfies(
            criteria ->
                assertThat(criteria).is(
                    copyFiltersAre(copy, (a, b) ->
                        (a == null || a instanceof Boolean)
                            ? a == b
                            : (a != b && a.equals(b))
                    )
                ),
            criteria -> assertThat(criteria).isEqualTo(copy),
            criteria -> assertThat(criteria).hasSameHashCodeAs(copy)
        );

        assertThat(copy).satisfies(
            criteria ->
                assertThat(criteria).is(
                    criteriaFiltersAre(filter -> filter != null)
                ),
            criteria ->
                assertThat(criteria).isEqualTo(materialRequisitionCriteria)
        );
    }

    @Test
    void toStringVerifier() {
        var materialRequisitionCriteria = new MaterialRequisitionCriteria();

        assertThat(materialRequisitionCriteria).hasToString(
            "MaterialRequisitionCriteria{}"
        );
    }

    private static void setAllFilters(
        MaterialRequisitionCriteria materialRequisitionCriteria
    ) {
        materialRequisitionCriteria.id();
        materialRequisitionCriteria.requestCode();
        materialRequisitionCriteria.docEntry();
        materialRequisitionCriteria.docNum();
        materialRequisitionCriteria.docType();
        materialRequisitionCriteria.canceled();
        materialRequisitionCriteria.objType();
        materialRequisitionCriteria.docDate();
        materialRequisitionCriteria.docDueDate();
        materialRequisitionCriteria.taxDate();
        materialRequisitionCriteria.docCur();
        materialRequisitionCriteria.docTotal();
        materialRequisitionCriteria.docTotalSy();
        materialRequisitionCriteria.max1099();
        materialRequisitionCriteria.ref1();
        materialRequisitionCriteria.jrnlMemo();
        materialRequisitionCriteria.docTime();
        materialRequisitionCriteria.filler();
        materialRequisitionCriteria.fromWhsCode();
        materialRequisitionCriteria.toWhsCode();
        materialRequisitionCriteria.uPurNvGiao();
        materialRequisitionCriteria.uPurNvNhan();
        materialRequisitionCriteria.itemCount();
        materialRequisitionCriteria.totalQuantity();
        materialRequisitionCriteria.userSign();
        materialRequisitionCriteria.stationId();
        materialRequisitionCriteria.createDate();
        materialRequisitionCriteria.createTs();
        materialRequisitionCriteria.updateDate();
        materialRequisitionCriteria.updateTs();
        materialRequisitionCriteria.source();
        materialRequisitionCriteria.approverScenarioId();
        materialRequisitionCriteria.approver();
        materialRequisitionCriteria.description();
        materialRequisitionCriteria.status();
        materialRequisitionCriteria.createdBy();
        materialRequisitionCriteria.createdAt();
        materialRequisitionCriteria.updatedBy();
        materialRequisitionCriteria.updatedAt();
        materialRequisitionCriteria.deletedBy();
        materialRequisitionCriteria.deletedAt();
        materialRequisitionCriteria.rejectedAt();
        materialRequisitionCriteria.rejectReason();
        materialRequisitionCriteria.itemsId();
        materialRequisitionCriteria.distinct();
    }

    private static Condition<MaterialRequisitionCriteria> criteriaFiltersAre(
        Function<Object, Boolean> condition
    ) {
        return new Condition<>(
            criteria ->
                condition.apply(criteria.getId()) &&
                condition.apply(criteria.getRequestCode()) &&
                condition.apply(criteria.getDocEntry()) &&
                condition.apply(criteria.getDocNum()) &&
                condition.apply(criteria.getDocType()) &&
                condition.apply(criteria.getCanceled()) &&
                condition.apply(criteria.getObjType()) &&
                condition.apply(criteria.getDocDate()) &&
                condition.apply(criteria.getDocDueDate()) &&
                condition.apply(criteria.getTaxDate()) &&
                condition.apply(criteria.getDocCur()) &&
                condition.apply(criteria.getDocTotal()) &&
                condition.apply(criteria.getDocTotalSy()) &&
                condition.apply(criteria.getMax1099()) &&
                condition.apply(criteria.getRef1()) &&
                condition.apply(criteria.getJrnlMemo()) &&
                condition.apply(criteria.getDocTime()) &&
                condition.apply(criteria.getFiller()) &&
                condition.apply(criteria.getFromWhsCode()) &&
                condition.apply(criteria.getToWhsCode()) &&
                condition.apply(criteria.getuPurNvGiao()) &&
                condition.apply(criteria.getuPurNvNhan()) &&
                condition.apply(criteria.getItemCount()) &&
                condition.apply(criteria.getTotalQuantity()) &&
                condition.apply(criteria.getUserSign()) &&
                condition.apply(criteria.getStationId()) &&
                condition.apply(criteria.getCreateDate()) &&
                condition.apply(criteria.getCreateTs()) &&
                condition.apply(criteria.getUpdateDate()) &&
                condition.apply(criteria.getUpdateTs()) &&
                condition.apply(criteria.getSource()) &&
                condition.apply(criteria.getApproverScenarioId()) &&
                condition.apply(criteria.getApprover()) &&
                condition.apply(criteria.getDescription()) &&
                condition.apply(criteria.getStatus()) &&
                condition.apply(criteria.getCreatedBy()) &&
                condition.apply(criteria.getCreatedAt()) &&
                condition.apply(criteria.getUpdatedBy()) &&
                condition.apply(criteria.getUpdatedAt()) &&
                condition.apply(criteria.getDeletedBy()) &&
                condition.apply(criteria.getDeletedAt()) &&
                condition.apply(criteria.getRejectedAt()) &&
                condition.apply(criteria.getRejectReason()) &&
                condition.apply(criteria.getItemsId()) &&
                condition.apply(criteria.getDistinct()),
            "every filter matches"
        );
    }

    private static Condition<MaterialRequisitionCriteria> copyFiltersAre(
        MaterialRequisitionCriteria copy,
        BiFunction<Object, Object, Boolean> condition
    ) {
        return new Condition<>(
            criteria ->
                condition.apply(criteria.getId(), copy.getId()) &&
                condition.apply(
                    criteria.getRequestCode(),
                    copy.getRequestCode()
                ) &&
                condition.apply(criteria.getDocEntry(), copy.getDocEntry()) &&
                condition.apply(criteria.getDocNum(), copy.getDocNum()) &&
                condition.apply(criteria.getDocType(), copy.getDocType()) &&
                condition.apply(criteria.getCanceled(), copy.getCanceled()) &&
                condition.apply(criteria.getObjType(), copy.getObjType()) &&
                condition.apply(criteria.getDocDate(), copy.getDocDate()) &&
                condition.apply(
                    criteria.getDocDueDate(),
                    copy.getDocDueDate()
                ) &&
                condition.apply(criteria.getTaxDate(), copy.getTaxDate()) &&
                condition.apply(criteria.getDocCur(), copy.getDocCur()) &&
                condition.apply(criteria.getDocTotal(), copy.getDocTotal()) &&
                condition.apply(
                    criteria.getDocTotalSy(),
                    copy.getDocTotalSy()
                ) &&
                condition.apply(criteria.getMax1099(), copy.getMax1099()) &&
                condition.apply(criteria.getRef1(), copy.getRef1()) &&
                condition.apply(criteria.getJrnlMemo(), copy.getJrnlMemo()) &&
                condition.apply(criteria.getDocTime(), copy.getDocTime()) &&
                condition.apply(criteria.getFiller(), copy.getFiller()) &&
                condition.apply(
                    criteria.getFromWhsCode(),
                    copy.getFromWhsCode()
                ) &&
                condition.apply(criteria.getToWhsCode(), copy.getToWhsCode()) &&
                condition.apply(
                    criteria.getuPurNvGiao(),
                    copy.getuPurNvGiao()
                ) &&
                condition.apply(
                    criteria.getuPurNvNhan(),
                    copy.getuPurNvNhan()
                ) &&
                condition.apply(criteria.getItemCount(), copy.getItemCount()) &&
                condition.apply(
                    criteria.getTotalQuantity(),
                    copy.getTotalQuantity()
                ) &&
                condition.apply(criteria.getUserSign(), copy.getUserSign()) &&
                condition.apply(criteria.getStationId(), copy.getStationId()) &&
                condition.apply(
                    criteria.getCreateDate(),
                    copy.getCreateDate()
                ) &&
                condition.apply(criteria.getCreateTs(), copy.getCreateTs()) &&
                condition.apply(
                    criteria.getUpdateDate(),
                    copy.getUpdateDate()
                ) &&
                condition.apply(criteria.getUpdateTs(), copy.getUpdateTs()) &&
                condition.apply(criteria.getSource(), copy.getSource()) &&
                condition.apply(
                    criteria.getApproverScenarioId(),
                    copy.getApproverScenarioId()
                ) &&
                condition.apply(criteria.getApprover(), copy.getApprover()) &&
                condition.apply(
                    criteria.getDescription(),
                    copy.getDescription()
                ) &&
                condition.apply(criteria.getStatus(), copy.getStatus()) &&
                condition.apply(criteria.getCreatedBy(), copy.getCreatedBy()) &&
                condition.apply(criteria.getCreatedAt(), copy.getCreatedAt()) &&
                condition.apply(criteria.getUpdatedBy(), copy.getUpdatedBy()) &&
                condition.apply(criteria.getUpdatedAt(), copy.getUpdatedAt()) &&
                condition.apply(criteria.getDeletedBy(), copy.getDeletedBy()) &&
                condition.apply(criteria.getDeletedAt(), copy.getDeletedAt()) &&
                condition.apply(
                    criteria.getRejectedAt(),
                    copy.getRejectedAt()
                ) &&
                condition.apply(
                    criteria.getRejectReason(),
                    copy.getRejectReason()
                ) &&
                condition.apply(criteria.getItemsId(), copy.getItemsId()) &&
                condition.apply(criteria.getDistinct(), copy.getDistinct()),
            "every filter matches"
        );
    }
}

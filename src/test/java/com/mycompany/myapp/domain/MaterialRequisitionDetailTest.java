package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.MaterialRequisitionDetailTestSamples.*;
import static com.mycompany.myapp.domain.MaterialRequisitionItemTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class MaterialRequisitionDetailTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisitionDetail.class);
        MaterialRequisitionDetail materialRequisitionDetail1 =
            getMaterialRequisitionDetailSample1();
        MaterialRequisitionDetail materialRequisitionDetail2 =
            new MaterialRequisitionDetail();
        assertThat(materialRequisitionDetail1).isNotEqualTo(
            materialRequisitionDetail2
        );

        materialRequisitionDetail2.setId(materialRequisitionDetail1.getId());
        assertThat(materialRequisitionDetail1).isEqualTo(
            materialRequisitionDetail2
        );

        materialRequisitionDetail2 = getMaterialRequisitionDetailSample2();
        assertThat(materialRequisitionDetail1).isNotEqualTo(
            materialRequisitionDetail2
        );
    }

    @Test
    void materialRequisitionItemTest() throws Exception {
        MaterialRequisitionDetail materialRequisitionDetail =
            getMaterialRequisitionDetailRandomSampleGenerator();
        MaterialRequisitionItem materialRequisitionItemBack =
            getMaterialRequisitionItemRandomSampleGenerator();

        materialRequisitionDetail.setMaterialRequisitionItem(
            materialRequisitionItemBack
        );
        assertThat(
            materialRequisitionDetail.getMaterialRequisitionItem()
        ).isEqualTo(materialRequisitionItemBack);

        materialRequisitionDetail.materialRequisitionItem(null);
        assertThat(
            materialRequisitionDetail.getMaterialRequisitionItem()
        ).isNull();
    }
}

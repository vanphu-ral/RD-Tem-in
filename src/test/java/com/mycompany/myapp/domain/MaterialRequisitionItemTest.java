package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.MaterialRequisitionDetailTestSamples.*;
import static com.mycompany.myapp.domain.MaterialRequisitionItemTestSamples.*;
import static com.mycompany.myapp.domain.MaterialRequisitionTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class MaterialRequisitionItemTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisitionItem.class);
        MaterialRequisitionItem materialRequisitionItem1 =
            getMaterialRequisitionItemSample1();
        MaterialRequisitionItem materialRequisitionItem2 =
            new MaterialRequisitionItem();
        assertThat(materialRequisitionItem1).isNotEqualTo(
            materialRequisitionItem2
        );

        materialRequisitionItem2.setId(materialRequisitionItem1.getId());
        assertThat(materialRequisitionItem1).isEqualTo(
            materialRequisitionItem2
        );

        materialRequisitionItem2 = getMaterialRequisitionItemSample2();
        assertThat(materialRequisitionItem1).isNotEqualTo(
            materialRequisitionItem2
        );
    }

    @Test
    void detailsTest() throws Exception {
        MaterialRequisitionItem materialRequisitionItem =
            getMaterialRequisitionItemRandomSampleGenerator();
        MaterialRequisitionDetail materialRequisitionDetailBack =
            getMaterialRequisitionDetailRandomSampleGenerator();

        materialRequisitionItem.addDetails(materialRequisitionDetailBack);
        assertThat(materialRequisitionItem.getDetails()).containsOnly(
            materialRequisitionDetailBack
        );
        assertThat(
            materialRequisitionDetailBack.getMaterialRequisitionItem()
        ).isEqualTo(materialRequisitionItem);

        materialRequisitionItem.removeDetails(materialRequisitionDetailBack);
        assertThat(materialRequisitionItem.getDetails()).doesNotContain(
            materialRequisitionDetailBack
        );
        assertThat(
            materialRequisitionDetailBack.getMaterialRequisitionItem()
        ).isNull();

        materialRequisitionItem.details(
            new HashSet<>(Set.of(materialRequisitionDetailBack))
        );
        assertThat(materialRequisitionItem.getDetails()).containsOnly(
            materialRequisitionDetailBack
        );
        assertThat(
            materialRequisitionDetailBack.getMaterialRequisitionItem()
        ).isEqualTo(materialRequisitionItem);

        materialRequisitionItem.setDetails(new HashSet<>());
        assertThat(materialRequisitionItem.getDetails()).doesNotContain(
            materialRequisitionDetailBack
        );
        assertThat(
            materialRequisitionDetailBack.getMaterialRequisitionItem()
        ).isNull();
    }

    @Test
    void materialRequisitionTest() throws Exception {
        MaterialRequisitionItem materialRequisitionItem =
            getMaterialRequisitionItemRandomSampleGenerator();
        MaterialRequisition materialRequisitionBack =
            getMaterialRequisitionRandomSampleGenerator();

        materialRequisitionItem.setMaterialRequisition(materialRequisitionBack);
        assertThat(materialRequisitionItem.getMaterialRequisition()).isEqualTo(
            materialRequisitionBack
        );

        materialRequisitionItem.materialRequisition(null);
        assertThat(materialRequisitionItem.getMaterialRequisition()).isNull();
    }
}

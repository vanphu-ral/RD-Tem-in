package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.MaterialRequisitionItemTestSamples.*;
import static com.mycompany.myapp.domain.MaterialRequisitionTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class MaterialRequisitionTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisition.class);
        MaterialRequisition materialRequisition1 =
            getMaterialRequisitionSample1();
        MaterialRequisition materialRequisition2 = new MaterialRequisition();
        assertThat(materialRequisition1).isNotEqualTo(materialRequisition2);

        materialRequisition2.setId(materialRequisition1.getId());
        assertThat(materialRequisition1).isEqualTo(materialRequisition2);

        materialRequisition2 = getMaterialRequisitionSample2();
        assertThat(materialRequisition1).isNotEqualTo(materialRequisition2);
    }

    @Test
    void itemsTest() throws Exception {
        MaterialRequisition materialRequisition =
            getMaterialRequisitionRandomSampleGenerator();
        MaterialRequisitionItem materialRequisitionItemBack =
            getMaterialRequisitionItemRandomSampleGenerator();

        materialRequisition.addItems(materialRequisitionItemBack);
        assertThat(materialRequisition.getItems()).containsOnly(
            materialRequisitionItemBack
        );
        assertThat(
            materialRequisitionItemBack.getMaterialRequisition()
        ).isEqualTo(materialRequisition);

        materialRequisition.removeItems(materialRequisitionItemBack);
        assertThat(materialRequisition.getItems()).doesNotContain(
            materialRequisitionItemBack
        );
        assertThat(
            materialRequisitionItemBack.getMaterialRequisition()
        ).isNull();

        materialRequisition.items(
            new HashSet<>(Set.of(materialRequisitionItemBack))
        );
        assertThat(materialRequisition.getItems()).containsOnly(
            materialRequisitionItemBack
        );
        assertThat(
            materialRequisitionItemBack.getMaterialRequisition()
        ).isEqualTo(materialRequisition);

        materialRequisition.setItems(new HashSet<>());
        assertThat(materialRequisition.getItems()).doesNotContain(
            materialRequisitionItemBack
        );
        assertThat(
            materialRequisitionItemBack.getMaterialRequisition()
        ).isNull();
    }
}

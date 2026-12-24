package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class MaterialRequisitionItemDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisitionItemDTO.class);
        MaterialRequisitionItemDTO materialRequisitionItemDTO1 =
            new MaterialRequisitionItemDTO();
        materialRequisitionItemDTO1.setId(1L);
        MaterialRequisitionItemDTO materialRequisitionItemDTO2 =
            new MaterialRequisitionItemDTO();
        assertThat(materialRequisitionItemDTO1).isNotEqualTo(
            materialRequisitionItemDTO2
        );
        materialRequisitionItemDTO2.setId(materialRequisitionItemDTO1.getId());
        assertThat(materialRequisitionItemDTO1).isEqualTo(
            materialRequisitionItemDTO2
        );
        materialRequisitionItemDTO2.setId(2L);
        assertThat(materialRequisitionItemDTO1).isNotEqualTo(
            materialRequisitionItemDTO2
        );
        materialRequisitionItemDTO1.setId(null);
        assertThat(materialRequisitionItemDTO1).isNotEqualTo(
            materialRequisitionItemDTO2
        );
    }
}

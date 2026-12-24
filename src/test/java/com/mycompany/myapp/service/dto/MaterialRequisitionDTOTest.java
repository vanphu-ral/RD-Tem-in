package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class MaterialRequisitionDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisitionDTO.class);
        MaterialRequisitionDTO materialRequisitionDTO1 =
            new MaterialRequisitionDTO();
        materialRequisitionDTO1.setId(1L);
        MaterialRequisitionDTO materialRequisitionDTO2 =
            new MaterialRequisitionDTO();
        assertThat(materialRequisitionDTO1).isNotEqualTo(
            materialRequisitionDTO2
        );
        materialRequisitionDTO2.setId(materialRequisitionDTO1.getId());
        assertThat(materialRequisitionDTO1).isEqualTo(materialRequisitionDTO2);
        materialRequisitionDTO2.setId(2L);
        assertThat(materialRequisitionDTO1).isNotEqualTo(
            materialRequisitionDTO2
        );
        materialRequisitionDTO1.setId(null);
        assertThat(materialRequisitionDTO1).isNotEqualTo(
            materialRequisitionDTO2
        );
    }
}

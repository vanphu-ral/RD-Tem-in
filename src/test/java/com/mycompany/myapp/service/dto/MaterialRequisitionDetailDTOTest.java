package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class MaterialRequisitionDetailDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(MaterialRequisitionDetailDTO.class);
        MaterialRequisitionDetailDTO materialRequisitionDetailDTO1 =
            new MaterialRequisitionDetailDTO();
        materialRequisitionDetailDTO1.setId(1L);
        MaterialRequisitionDetailDTO materialRequisitionDetailDTO2 =
            new MaterialRequisitionDetailDTO();
        assertThat(materialRequisitionDetailDTO1).isNotEqualTo(
            materialRequisitionDetailDTO2
        );
        materialRequisitionDetailDTO2.setId(
            materialRequisitionDetailDTO1.getId()
        );
        assertThat(materialRequisitionDetailDTO1).isEqualTo(
            materialRequisitionDetailDTO2
        );
        materialRequisitionDetailDTO2.setId(2L);
        assertThat(materialRequisitionDetailDTO1).isNotEqualTo(
            materialRequisitionDetailDTO2
        );
        materialRequisitionDetailDTO1.setId(null);
        assertThat(materialRequisitionDetailDTO1).isNotEqualTo(
            materialRequisitionDetailDTO2
        );
    }
}

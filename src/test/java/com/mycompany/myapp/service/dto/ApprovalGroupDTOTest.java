package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalGroupDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalGroupDTO.class);
        ApprovalGroupDTO approvalGroupDTO1 = new ApprovalGroupDTO();
        approvalGroupDTO1.setId(1L);
        ApprovalGroupDTO approvalGroupDTO2 = new ApprovalGroupDTO();
        assertThat(approvalGroupDTO1).isNotEqualTo(approvalGroupDTO2);
        approvalGroupDTO2.setId(approvalGroupDTO1.getId());
        assertThat(approvalGroupDTO1).isEqualTo(approvalGroupDTO2);
        approvalGroupDTO2.setId(2L);
        assertThat(approvalGroupDTO1).isNotEqualTo(approvalGroupDTO2);
        approvalGroupDTO1.setId(null);
        assertThat(approvalGroupDTO1).isNotEqualTo(approvalGroupDTO2);
    }
}

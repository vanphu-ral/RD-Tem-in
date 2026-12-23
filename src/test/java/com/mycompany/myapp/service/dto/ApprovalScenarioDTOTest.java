package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalScenarioDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenarioDTO.class);
        ApprovalScenarioDTO approvalScenarioDTO1 = new ApprovalScenarioDTO();
        approvalScenarioDTO1.setId(1L);
        ApprovalScenarioDTO approvalScenarioDTO2 = new ApprovalScenarioDTO();
        assertThat(approvalScenarioDTO1).isNotEqualTo(approvalScenarioDTO2);
        approvalScenarioDTO2.setId(approvalScenarioDTO1.getId());
        assertThat(approvalScenarioDTO1).isEqualTo(approvalScenarioDTO2);
        approvalScenarioDTO2.setId(2L);
        assertThat(approvalScenarioDTO1).isNotEqualTo(approvalScenarioDTO2);
        approvalScenarioDTO1.setId(null);
        assertThat(approvalScenarioDTO1).isNotEqualTo(approvalScenarioDTO2);
    }
}

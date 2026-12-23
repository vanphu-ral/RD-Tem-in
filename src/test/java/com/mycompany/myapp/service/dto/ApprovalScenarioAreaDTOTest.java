package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalScenarioAreaDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenarioAreaDTO.class);
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO1 =
            new ApprovalScenarioAreaDTO();
        approvalScenarioAreaDTO1.setId(1L);
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO2 =
            new ApprovalScenarioAreaDTO();
        assertThat(approvalScenarioAreaDTO1).isNotEqualTo(
            approvalScenarioAreaDTO2
        );
        approvalScenarioAreaDTO2.setId(approvalScenarioAreaDTO1.getId());
        assertThat(approvalScenarioAreaDTO1).isEqualTo(
            approvalScenarioAreaDTO2
        );
        approvalScenarioAreaDTO2.setId(2L);
        assertThat(approvalScenarioAreaDTO1).isNotEqualTo(
            approvalScenarioAreaDTO2
        );
        approvalScenarioAreaDTO1.setId(null);
        assertThat(approvalScenarioAreaDTO1).isNotEqualTo(
            approvalScenarioAreaDTO2
        );
    }
}

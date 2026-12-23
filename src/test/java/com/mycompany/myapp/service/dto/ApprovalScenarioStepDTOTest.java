package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalScenarioStepDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenarioStepDTO.class);
        ApprovalScenarioStepDTO approvalScenarioStepDTO1 =
            new ApprovalScenarioStepDTO();
        approvalScenarioStepDTO1.setId(1L);
        ApprovalScenarioStepDTO approvalScenarioStepDTO2 =
            new ApprovalScenarioStepDTO();
        assertThat(approvalScenarioStepDTO1).isNotEqualTo(
            approvalScenarioStepDTO2
        );
        approvalScenarioStepDTO2.setId(approvalScenarioStepDTO1.getId());
        assertThat(approvalScenarioStepDTO1).isEqualTo(
            approvalScenarioStepDTO2
        );
        approvalScenarioStepDTO2.setId(2L);
        assertThat(approvalScenarioStepDTO1).isNotEqualTo(
            approvalScenarioStepDTO2
        );
        approvalScenarioStepDTO1.setId(null);
        assertThat(approvalScenarioStepDTO1).isNotEqualTo(
            approvalScenarioStepDTO2
        );
    }
}

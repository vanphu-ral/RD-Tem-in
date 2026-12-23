package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.ApprovalGroupTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalScenarioAreaTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalScenarioStepTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalScenarioStepTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenarioStep.class);
        ApprovalScenarioStep approvalScenarioStep1 =
            getApprovalScenarioStepSample1();
        ApprovalScenarioStep approvalScenarioStep2 = new ApprovalScenarioStep();
        assertThat(approvalScenarioStep1).isNotEqualTo(approvalScenarioStep2);

        approvalScenarioStep2.setId(approvalScenarioStep1.getId());
        assertThat(approvalScenarioStep1).isEqualTo(approvalScenarioStep2);

        approvalScenarioStep2 = getApprovalScenarioStepSample2();
        assertThat(approvalScenarioStep1).isNotEqualTo(approvalScenarioStep2);
    }

    @Test
    void approvalGroupTest() throws Exception {
        ApprovalScenarioStep approvalScenarioStep =
            getApprovalScenarioStepRandomSampleGenerator();
        ApprovalGroup approvalGroupBack =
            getApprovalGroupRandomSampleGenerator();

        approvalScenarioStep.setApprovalGroup(approvalGroupBack);
        assertThat(approvalScenarioStep.getApprovalGroup()).isEqualTo(
            approvalGroupBack
        );

        approvalScenarioStep.approvalGroup(null);
        assertThat(approvalScenarioStep.getApprovalGroup()).isNull();
    }

    @Test
    void approvalScenarioAreaTest() throws Exception {
        ApprovalScenarioStep approvalScenarioStep =
            getApprovalScenarioStepRandomSampleGenerator();
        ApprovalScenarioArea approvalScenarioAreaBack =
            getApprovalScenarioAreaRandomSampleGenerator();

        approvalScenarioStep.setApprovalScenarioArea(approvalScenarioAreaBack);
        assertThat(approvalScenarioStep.getApprovalScenarioArea()).isEqualTo(
            approvalScenarioAreaBack
        );

        approvalScenarioStep.approvalScenarioArea(null);
        assertThat(approvalScenarioStep.getApprovalScenarioArea()).isNull();
    }
}

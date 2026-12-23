package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.ApprovalScenarioAreaTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalScenarioStepTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalScenarioTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ApprovalScenarioAreaTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenarioArea.class);
        ApprovalScenarioArea approvalScenarioArea1 =
            getApprovalScenarioAreaSample1();
        ApprovalScenarioArea approvalScenarioArea2 = new ApprovalScenarioArea();
        assertThat(approvalScenarioArea1).isNotEqualTo(approvalScenarioArea2);

        approvalScenarioArea2.setId(approvalScenarioArea1.getId());
        assertThat(approvalScenarioArea1).isEqualTo(approvalScenarioArea2);

        approvalScenarioArea2 = getApprovalScenarioAreaSample2();
        assertThat(approvalScenarioArea1).isNotEqualTo(approvalScenarioArea2);
    }

    @Test
    void stepsTest() throws Exception {
        ApprovalScenarioArea approvalScenarioArea =
            getApprovalScenarioAreaRandomSampleGenerator();
        ApprovalScenarioStep approvalScenarioStepBack =
            getApprovalScenarioStepRandomSampleGenerator();

        approvalScenarioArea.addSteps(approvalScenarioStepBack);
        assertThat(approvalScenarioArea.getSteps()).containsOnly(
            approvalScenarioStepBack
        );
        assertThat(
            approvalScenarioStepBack.getApprovalScenarioArea()
        ).isEqualTo(approvalScenarioArea);

        approvalScenarioArea.removeSteps(approvalScenarioStepBack);
        assertThat(approvalScenarioArea.getSteps()).doesNotContain(
            approvalScenarioStepBack
        );
        assertThat(approvalScenarioStepBack.getApprovalScenarioArea()).isNull();

        approvalScenarioArea.steps(
            new HashSet<>(Set.of(approvalScenarioStepBack))
        );
        assertThat(approvalScenarioArea.getSteps()).containsOnly(
            approvalScenarioStepBack
        );
        assertThat(
            approvalScenarioStepBack.getApprovalScenarioArea()
        ).isEqualTo(approvalScenarioArea);

        approvalScenarioArea.setSteps(new HashSet<>());
        assertThat(approvalScenarioArea.getSteps()).doesNotContain(
            approvalScenarioStepBack
        );
        assertThat(approvalScenarioStepBack.getApprovalScenarioArea()).isNull();
    }

    @Test
    void approvalScenarioTest() throws Exception {
        ApprovalScenarioArea approvalScenarioArea =
            getApprovalScenarioAreaRandomSampleGenerator();
        ApprovalScenario approvalScenarioBack =
            getApprovalScenarioRandomSampleGenerator();

        approvalScenarioArea.setApprovalScenario(approvalScenarioBack);
        assertThat(approvalScenarioArea.getApprovalScenario()).isEqualTo(
            approvalScenarioBack
        );

        approvalScenarioArea.approvalScenario(null);
        assertThat(approvalScenarioArea.getApprovalScenario()).isNull();
    }
}

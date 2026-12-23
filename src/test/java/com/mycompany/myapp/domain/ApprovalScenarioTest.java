package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.ApprovalScenarioAreaTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalScenarioTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ApprovalScenarioTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalScenario.class);
        ApprovalScenario approvalScenario1 = getApprovalScenarioSample1();
        ApprovalScenario approvalScenario2 = new ApprovalScenario();
        assertThat(approvalScenario1).isNotEqualTo(approvalScenario2);

        approvalScenario2.setId(approvalScenario1.getId());
        assertThat(approvalScenario1).isEqualTo(approvalScenario2);

        approvalScenario2 = getApprovalScenarioSample2();
        assertThat(approvalScenario1).isNotEqualTo(approvalScenario2);
    }

    @Test
    void areasTest() throws Exception {
        ApprovalScenario approvalScenario =
            getApprovalScenarioRandomSampleGenerator();
        ApprovalScenarioArea approvalScenarioAreaBack =
            getApprovalScenarioAreaRandomSampleGenerator();

        approvalScenario.addAreas(approvalScenarioAreaBack);
        assertThat(approvalScenario.getAreas()).containsOnly(
            approvalScenarioAreaBack
        );
        assertThat(approvalScenarioAreaBack.getApprovalScenario()).isEqualTo(
            approvalScenario
        );

        approvalScenario.removeAreas(approvalScenarioAreaBack);
        assertThat(approvalScenario.getAreas()).doesNotContain(
            approvalScenarioAreaBack
        );
        assertThat(approvalScenarioAreaBack.getApprovalScenario()).isNull();

        approvalScenario.areas(new HashSet<>(Set.of(approvalScenarioAreaBack)));
        assertThat(approvalScenario.getAreas()).containsOnly(
            approvalScenarioAreaBack
        );
        assertThat(approvalScenarioAreaBack.getApprovalScenario()).isEqualTo(
            approvalScenario
        );

        approvalScenario.setAreas(new HashSet<>());
        assertThat(approvalScenario.getAreas()).doesNotContain(
            approvalScenarioAreaBack
        );
        assertThat(approvalScenarioAreaBack.getApprovalScenario()).isNull();
    }
}

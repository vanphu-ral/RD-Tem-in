package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.ApprovalScenarioStepAsserts.*;
import static com.mycompany.myapp.domain.ApprovalScenarioStepTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApprovalScenarioStepMapperTest {

    private ApprovalScenarioStepMapper approvalScenarioStepMapper;

    @BeforeEach
    void setUp() {
        approvalScenarioStepMapper = new ApprovalScenarioStepMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getApprovalScenarioStepSample1();
        var actual = approvalScenarioStepMapper.toEntity(
            approvalScenarioStepMapper.toDto(expected)
        );
        assertApprovalScenarioStepAllPropertiesEquals(expected, actual);
    }
}

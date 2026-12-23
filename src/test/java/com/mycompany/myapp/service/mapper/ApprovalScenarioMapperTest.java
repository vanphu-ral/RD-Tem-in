package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.ApprovalScenarioAsserts.*;
import static com.mycompany.myapp.domain.ApprovalScenarioTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApprovalScenarioMapperTest {

    private ApprovalScenarioMapper approvalScenarioMapper;

    @BeforeEach
    void setUp() {
        approvalScenarioMapper = new ApprovalScenarioMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getApprovalScenarioSample1();
        var actual = approvalScenarioMapper.toEntity(
            approvalScenarioMapper.toDto(expected)
        );
        assertApprovalScenarioAllPropertiesEquals(expected, actual);
    }
}

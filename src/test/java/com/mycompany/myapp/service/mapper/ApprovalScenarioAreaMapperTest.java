package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.ApprovalScenarioAreaAsserts.*;
import static com.mycompany.myapp.domain.ApprovalScenarioAreaTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApprovalScenarioAreaMapperTest {

    private ApprovalScenarioAreaMapper approvalScenarioAreaMapper;

    @BeforeEach
    void setUp() {
        approvalScenarioAreaMapper = new ApprovalScenarioAreaMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getApprovalScenarioAreaSample1();
        var actual = approvalScenarioAreaMapper.toEntity(
            approvalScenarioAreaMapper.toDto(expected)
        );
        assertApprovalScenarioAreaAllPropertiesEquals(expected, actual);
    }
}

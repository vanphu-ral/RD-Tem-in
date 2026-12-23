package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.ApprovalGroupAsserts.*;
import static com.mycompany.myapp.domain.ApprovalGroupTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApprovalGroupMapperTest {

    private ApprovalGroupMapper approvalGroupMapper;

    @BeforeEach
    void setUp() {
        approvalGroupMapper = new ApprovalGroupMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getApprovalGroupSample1();
        var actual = approvalGroupMapper.toEntity(
            approvalGroupMapper.toDto(expected)
        );
        assertApprovalGroupAllPropertiesEquals(expected, actual);
    }
}

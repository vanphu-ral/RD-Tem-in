package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.ApprovalGroupMemberAsserts.*;
import static com.mycompany.myapp.domain.ApprovalGroupMemberTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApprovalGroupMemberMapperTest {

    private ApprovalGroupMemberMapper approvalGroupMemberMapper;

    @BeforeEach
    void setUp() {
        approvalGroupMemberMapper = new ApprovalGroupMemberMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getApprovalGroupMemberSample1();
        var actual = approvalGroupMemberMapper.toEntity(
            approvalGroupMemberMapper.toDto(expected)
        );
        assertApprovalGroupMemberAllPropertiesEquals(expected, actual);
    }
}

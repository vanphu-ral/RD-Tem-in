package com.mycompany.myapp.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalGroupMemberDTOTest {

    @Test
    void dtoEqualsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalGroupMemberDTO.class);
        ApprovalGroupMemberDTO approvalGroupMemberDTO1 =
            new ApprovalGroupMemberDTO();
        approvalGroupMemberDTO1.setId(1L);
        ApprovalGroupMemberDTO approvalGroupMemberDTO2 =
            new ApprovalGroupMemberDTO();
        assertThat(approvalGroupMemberDTO1).isNotEqualTo(
            approvalGroupMemberDTO2
        );
        approvalGroupMemberDTO2.setId(approvalGroupMemberDTO1.getId());
        assertThat(approvalGroupMemberDTO1).isEqualTo(approvalGroupMemberDTO2);
        approvalGroupMemberDTO2.setId(2L);
        assertThat(approvalGroupMemberDTO1).isNotEqualTo(
            approvalGroupMemberDTO2
        );
        approvalGroupMemberDTO1.setId(null);
        assertThat(approvalGroupMemberDTO1).isNotEqualTo(
            approvalGroupMemberDTO2
        );
    }
}

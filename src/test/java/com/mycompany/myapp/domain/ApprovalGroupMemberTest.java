package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.ApprovalGroupMemberTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalGroupTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import org.junit.jupiter.api.Test;

class ApprovalGroupMemberTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalGroupMember.class);
        ApprovalGroupMember approvalGroupMember1 =
            getApprovalGroupMemberSample1();
        ApprovalGroupMember approvalGroupMember2 = new ApprovalGroupMember();
        assertThat(approvalGroupMember1).isNotEqualTo(approvalGroupMember2);

        approvalGroupMember2.setId(approvalGroupMember1.getId());
        assertThat(approvalGroupMember1).isEqualTo(approvalGroupMember2);

        approvalGroupMember2 = getApprovalGroupMemberSample2();
        assertThat(approvalGroupMember1).isNotEqualTo(approvalGroupMember2);
    }

    @Test
    void approvalGroupTest() throws Exception {
        ApprovalGroupMember approvalGroupMember =
            getApprovalGroupMemberRandomSampleGenerator();
        ApprovalGroup approvalGroupBack =
            getApprovalGroupRandomSampleGenerator();

        approvalGroupMember.setApprovalGroup(approvalGroupBack);
        assertThat(approvalGroupMember.getApprovalGroup()).isEqualTo(
            approvalGroupBack
        );

        approvalGroupMember.approvalGroup(null);
        assertThat(approvalGroupMember.getApprovalGroup()).isNull();
    }
}

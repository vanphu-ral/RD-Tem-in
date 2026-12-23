package com.mycompany.myapp.domain;

import static com.mycompany.myapp.domain.ApprovalGroupMemberTestSamples.*;
import static com.mycompany.myapp.domain.ApprovalGroupTestSamples.*;
import static org.assertj.core.api.Assertions.assertThat;

import com.mycompany.myapp.web.rest.TestUtil;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ApprovalGroupTest {

    @Test
    void equalsVerifier() throws Exception {
        TestUtil.equalsVerifier(ApprovalGroup.class);
        ApprovalGroup approvalGroup1 = getApprovalGroupSample1();
        ApprovalGroup approvalGroup2 = new ApprovalGroup();
        assertThat(approvalGroup1).isNotEqualTo(approvalGroup2);

        approvalGroup2.setId(approvalGroup1.getId());
        assertThat(approvalGroup1).isEqualTo(approvalGroup2);

        approvalGroup2 = getApprovalGroupSample2();
        assertThat(approvalGroup1).isNotEqualTo(approvalGroup2);
    }

    @Test
    void membersTest() throws Exception {
        ApprovalGroup approvalGroup = getApprovalGroupRandomSampleGenerator();
        ApprovalGroupMember approvalGroupMemberBack =
            getApprovalGroupMemberRandomSampleGenerator();

        approvalGroup.addMembers(approvalGroupMemberBack);
        assertThat(approvalGroup.getMembers()).containsOnly(
            approvalGroupMemberBack
        );
        assertThat(approvalGroupMemberBack.getApprovalGroup()).isEqualTo(
            approvalGroup
        );

        approvalGroup.removeMembers(approvalGroupMemberBack);
        assertThat(approvalGroup.getMembers()).doesNotContain(
            approvalGroupMemberBack
        );
        assertThat(approvalGroupMemberBack.getApprovalGroup()).isNull();

        approvalGroup.members(new HashSet<>(Set.of(approvalGroupMemberBack)));
        assertThat(approvalGroup.getMembers()).containsOnly(
            approvalGroupMemberBack
        );
        assertThat(approvalGroupMemberBack.getApprovalGroup()).isEqualTo(
            approvalGroup
        );

        approvalGroup.setMembers(new HashSet<>());
        assertThat(approvalGroup.getMembers()).doesNotContain(
            approvalGroupMemberBack
        );
        assertThat(approvalGroupMemberBack.getApprovalGroup()).isNull();
    }
}

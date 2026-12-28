package com.mycompany.myapp.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.repository.ApprovalGroupRepository;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.dto.ApprovalScenarioFullDTO;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ApprovalScenarioFullServiceTest {

    @Mock
    private ApprovalScenarioRepository scenarioRepository;

    @Mock
    private ApprovalScenarioAreaRepository scenarioAreaRepository;

    @Mock
    private ApprovalScenarioStepRepository stepRepository;

    @Mock
    private ApprovalGroupRepository groupRepository;

    @Mock
    private ApprovalGroupMemberRepository memberRepository;

    @Mock
    private ApprovalSupport approvalSupport;

    @InjectMocks
    private ApprovalScenarioFullService service;

    @BeforeEach
    void setUp() {
        ApprovalGroup group1 = group(1L);
        ApprovalGroup group2 = group(2L);
        lenient()
            .when(groupRepository.findAllById(any()))
            .thenReturn(List.of(group1, group2));
        lenient()
            .when(memberRepository.findByApprovalGroupIdIn(anyCollection()))
            .thenReturn(
                List.of(
                    member(group1, "u1"),
                    member(group1, "u2"),
                    member(group2, "u1")
                )
            );
        lenient()
            .when(scenarioRepository.save(any()))
            .thenAnswer(i -> i.getArgument(0));
        lenient()
            .when(scenarioAreaRepository.save(any()))
            .thenAnswer(i -> i.getArgument(0));
        lenient()
            .when(stepRepository.save(any()))
            .thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void allowsSeveralApproversOfOneGroupInOneArea() {
        ApprovalScenarioFullDTO saved = service.create(
            scenario(step(1L, "u1"), step(1L, "u2"))
        );

        assertThat(saved.getAreas().get(0).getSteps())
            .extracting(ApprovalScenarioFullDTO.Step::getApproverUserId)
            .containsExactly("u1", "u2");
        assertThat(saved.getAreas().get(0).getSteps())
            .extracting(ApprovalScenarioFullDTO.Step::getStepOrder)
            .containsExactly(1, 2);
    }

    @Test
    void allowsOneApproverInSeveralGroups() {
        ApprovalScenarioFullDTO saved = service.create(
            scenario(step(1L, "u1"), step(2L, "u1"))
        );

        assertThat(saved.getAreas().get(0).getSteps()).hasSize(2);
    }

    @Test
    void rejectsSameApproverTwiceInOneGroup() {
        ApprovalScenarioFullDTO dto = scenario(
            step(1L, "u1"),
            step(1L, " u1 ")
        );

        assertThatThrownBy(() -> service.create(dto)).isInstanceOfSatisfying(
            BadRequestAlertException.class,
            e -> assertThat(e.getErrorKey()).isEqualTo("approverduplicated")
        );
        verify(scenarioRepository, never()).save(any());
    }

    private static ApprovalGroup group(Long id) {
        ApprovalGroup group = new ApprovalGroup();
        group.setId(id);
        group.setName("Nhóm " + id);
        return group;
    }

    private static ApprovalGroupMember member(
        ApprovalGroup group,
        String userId
    ) {
        ApprovalGroupMember member = new ApprovalGroupMember();
        member.setApprovalGroup(group);
        member.setUserId(userId);
        member.setUserName(userId);
        return member;
    }

    private static ApprovalScenarioFullDTO.Step step(
        Long groupId,
        String userId
    ) {
        ApprovalScenarioFullDTO.Step step = new ApprovalScenarioFullDTO.Step();
        step.setApprovalGroupId(groupId);
        step.setApproverUserId(userId);
        return step;
    }

    private static ApprovalScenarioFullDTO scenario(
        ApprovalScenarioFullDTO.Step... steps
    ) {
        ApprovalScenarioFullDTO.Area area = new ApprovalScenarioFullDTO.Area();
        area.setAreaId(3L);
        area.setApplyAs(ApprovalApplyAs.IMPORT);
        area.setSteps(new ArrayList<>(List.of(steps)));
        ApprovalScenarioFullDTO dto = new ApprovalScenarioFullDTO();
        dto.setName("KB");
        dto.setAreas(new ArrayList<>(List.of(area)));
        return dto;
    }
}

package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.domain.ApprovalScenarioStep;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalScenarioStepService;
import com.mycompany.myapp.service.ApprovalSupport;
import com.mycompany.myapp.service.dto.ApprovalScenarioStepDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioStepMapper;
import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalScenarioStep}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalScenarioStepServiceImpl
    implements ApprovalScenarioStepService {

    private static final String ENTITY_NAME = "approvalScenarioStep";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioStepServiceImpl.class
    );

    private final ApprovalScenarioStepRepository approvalScenarioStepRepository;

    private final ApprovalGroupMemberRepository approvalGroupMemberRepository;

    private final ApprovalScenarioStepMapper approvalScenarioStepMapper;

    private final ApprovalSupport approvalSupport;

    public ApprovalScenarioStepServiceImpl(
        ApprovalScenarioStepRepository approvalScenarioStepRepository,
        ApprovalGroupMemberRepository approvalGroupMemberRepository,
        ApprovalScenarioStepMapper approvalScenarioStepMapper,
        ApprovalSupport approvalSupport
    ) {
        this.approvalScenarioStepRepository = approvalScenarioStepRepository;
        this.approvalGroupMemberRepository = approvalGroupMemberRepository;
        this.approvalScenarioStepMapper = approvalScenarioStepMapper;
        this.approvalSupport = approvalSupport;
    }

    @Override
    public ApprovalScenarioStepDTO save(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) {
        log.debug(
            "Request to save ApprovalScenarioStep : {}",
            approvalScenarioStepDTO
        );
        ApprovalScenarioStep approvalScenarioStep =
            approvalScenarioStepMapper.toEntity(approvalScenarioStepDTO);
        validate(approvalScenarioStep);
        approvalScenarioStep = approvalScenarioStepRepository.save(
            approvalScenarioStep
        );
        approvalSupport.touchScenarioByAreaId(areaId(approvalScenarioStep));
        return approvalScenarioStepMapper.toDto(approvalScenarioStep);
    }

    @Override
    public ApprovalScenarioStepDTO update(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) {
        log.debug(
            "Request to update ApprovalScenarioStep : {}",
            approvalScenarioStepDTO
        );
        ApprovalScenarioStep approvalScenarioStep =
            approvalScenarioStepMapper.toEntity(approvalScenarioStepDTO);
        validate(approvalScenarioStep);
        approvalScenarioStep = approvalScenarioStepRepository.save(
            approvalScenarioStep
        );
        approvalSupport.touchScenarioByAreaId(areaId(approvalScenarioStep));
        return approvalScenarioStepMapper.toDto(approvalScenarioStep);
    }

    @Override
    public Optional<ApprovalScenarioStepDTO> partialUpdate(
        ApprovalScenarioStepDTO approvalScenarioStepDTO
    ) {
        log.debug(
            "Request to partially update ApprovalScenarioStep : {}",
            approvalScenarioStepDTO
        );

        return approvalScenarioStepRepository
            .findById(approvalScenarioStepDTO.getId())
            .map(existingApprovalScenarioStep -> {
                approvalScenarioStepMapper.partialUpdate(
                    existingApprovalScenarioStep,
                    approvalScenarioStepDTO
                );
                validate(existingApprovalScenarioStep);
                return existingApprovalScenarioStep;
            })
            .map(approvalScenarioStepRepository::save)
            .map(step -> {
                approvalSupport.touchScenarioByAreaId(areaId(step));
                return step;
            })
            .map(approvalScenarioStepMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<ApprovalScenarioStepDTO> findAll() {
        log.debug("Request to get all ApprovalScenarioSteps");
        return approvalScenarioStepRepository
            .findAll()
            .stream()
            .map(approvalScenarioStepMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    public Page<ApprovalScenarioStepDTO> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return approvalScenarioStepRepository
            .findAllWithEagerRelationships(pageable)
            .map(approvalScenarioStepMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalScenarioStepDTO> findOne(Long id) {
        log.debug("Request to get ApprovalScenarioStep : {}", id);
        return approvalScenarioStepRepository
            .findOneWithEagerRelationships(id)
            .map(approvalScenarioStepMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalScenarioStep : {}", id);
        approvalScenarioStepRepository
            .findById(id)
            .ifPresent(step ->
                approvalSupport.touchScenarioByAreaId(areaId(step))
            );
        approvalScenarioStepRepository.deleteById(id);
    }

    private void validate(ApprovalScenarioStep step) {
        Long areaId = areaId(step);
        Long groupId = step.getApprovalGroup() == null
            ? null
            : step.getApprovalGroup().getId();
        if (areaId == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn kho áp dụng",
                ENTITY_NAME,
                "arearequired"
            );
        }
        if (groupId == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn nhóm ký duyệt",
                ENTITY_NAME,
                "grouprequired"
            );
        }
        if (step.getStepOrder() == null || step.getStepOrder() < 1) {
            throw ApprovalSupport.badRequest(
                "Thứ tự ký phải từ 1 trở lên",
                ENTITY_NAME,
                "steporderinvalid"
            );
        }
        String approverUserId = step.getApproverUserId();
        if (approverUserId == null || approverUserId.isBlank()) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn người được duyệt ở kho này",
                ENTITY_NAME,
                "approverrequired"
            );
        }
        ApprovalGroupMember member = approvalGroupMemberRepository
            .findByApprovalGroupIdIn(List.of(groupId))
            .stream()
            .filter(m -> approverUserId.equals(m.getUserId()))
            .findFirst()
            .orElseThrow(() ->
                ApprovalSupport.badRequest(
                    "User " +
                    approverUserId +
                    " không phải thành viên của nhóm ký duyệt đã chọn",
                    ENTITY_NAME,
                    "approvernotmember"
                )
            );
        if (
            step.getApproverUserName() == null ||
            step.getApproverUserName().isBlank()
        ) {
            step.setApproverUserName(member.getUserName());
        }
        Long selfId = ApprovalSupport.idOrNone(step.getId());
        if (
            approvalScenarioStepRepository.existsByApprovalScenarioAreaIdAndApprovalGroupIdAndApproverUserIdAndIdNot(
                areaId,
                groupId,
                approverUserId,
                selfId
            )
        ) {
            throw ApprovalSupport.badRequest(
                "User " +
                approverUserId +
                " đã có trong nhóm ký duyệt này ở kho",
                ENTITY_NAME,
                "approverexists"
            );
        }
        if (
            approvalScenarioStepRepository.existsByApprovalScenarioAreaIdAndStepOrderAndIdNot(
                areaId,
                step.getStepOrder(),
                selfId
            )
        ) {
            throw ApprovalSupport.badRequest(
                "Thứ tự ký " + step.getStepOrder() + " đã có trong kho",
                ENTITY_NAME,
                "steporderexists"
            );
        }
    }

    private static Long areaId(ApprovalScenarioStep step) {
        return step.getApprovalScenarioArea() == null
            ? null
            : step.getApprovalScenarioArea().getId();
    }
}

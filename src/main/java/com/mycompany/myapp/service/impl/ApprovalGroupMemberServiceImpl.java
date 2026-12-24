package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalGroupMemberService;
import com.mycompany.myapp.service.ApprovalSupport;
import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
import com.mycompany.myapp.service.mapper.ApprovalGroupMemberMapper;
import java.util.LinkedList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalGroupMember}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalGroupMemberServiceImpl
    implements ApprovalGroupMemberService {

    private static final String ENTITY_NAME = "approvalGroupMember";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalGroupMemberServiceImpl.class
    );

    private final ApprovalGroupMemberRepository approvalGroupMemberRepository;

    private final ApprovalScenarioStepRepository approvalScenarioStepRepository;

    private final ApprovalGroupMemberMapper approvalGroupMemberMapper;

    public ApprovalGroupMemberServiceImpl(
        ApprovalGroupMemberRepository approvalGroupMemberRepository,
        ApprovalScenarioStepRepository approvalScenarioStepRepository,
        ApprovalGroupMemberMapper approvalGroupMemberMapper
    ) {
        this.approvalGroupMemberRepository = approvalGroupMemberRepository;
        this.approvalScenarioStepRepository = approvalScenarioStepRepository;
        this.approvalGroupMemberMapper = approvalGroupMemberMapper;
    }

    @Override
    public ApprovalGroupMemberDTO save(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to save ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );
        ApprovalGroupMember approvalGroupMember =
            approvalGroupMemberMapper.toEntity(approvalGroupMemberDTO);
        validate(approvalGroupMember);
        approvalGroupMember = approvalGroupMemberRepository.save(
            approvalGroupMember
        );
        return approvalGroupMemberMapper.toDto(approvalGroupMember);
    }

    @Override
    public ApprovalGroupMemberDTO update(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to update ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );
        ApprovalGroupMember existing = approvalGroupMemberRepository
            .findById(approvalGroupMemberDTO.getId())
            .orElseThrow(() ->
                ApprovalSupport.badRequest(
                    "Không tìm thấy thành viên",
                    ENTITY_NAME,
                    "idnotfound"
                )
            );
        Long oldGroupId = groupId(existing);
        String oldUserId = existing.getUserId();
        ApprovalGroupMember approvalGroupMember =
            approvalGroupMemberMapper.toEntity(approvalGroupMemberDTO);
        ensureNotApproverWhenChanged(
            oldGroupId,
            oldUserId,
            approvalGroupMember
        );
        validate(approvalGroupMember);
        approvalGroupMember = approvalGroupMemberRepository.save(
            approvalGroupMember
        );
        return approvalGroupMemberMapper.toDto(approvalGroupMember);
    }

    @Override
    public Optional<ApprovalGroupMemberDTO> partialUpdate(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to partially update ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );

        return approvalGroupMemberRepository
            .findById(approvalGroupMemberDTO.getId())
            .map(existingApprovalGroupMember -> {
                Long oldGroupId = groupId(existingApprovalGroupMember);
                String oldUserId = existingApprovalGroupMember.getUserId();
                approvalGroupMemberMapper.partialUpdate(
                    existingApprovalGroupMember,
                    approvalGroupMemberDTO
                );
                ensureNotApproverWhenChanged(
                    oldGroupId,
                    oldUserId,
                    existingApprovalGroupMember
                );
                validate(existingApprovalGroupMember);
                return existingApprovalGroupMember;
            })
            .map(approvalGroupMemberRepository::save)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<ApprovalGroupMemberDTO> findAll() {
        log.debug("Request to get all ApprovalGroupMembers");
        return approvalGroupMemberRepository
            .findAll()
            .stream()
            .map(approvalGroupMemberMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    public Page<ApprovalGroupMemberDTO> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return approvalGroupMemberRepository
            .findAllWithEagerRelationships(pageable)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalGroupMemberDTO> findOne(Long id) {
        log.debug("Request to get ApprovalGroupMember : {}", id);
        return approvalGroupMemberRepository
            .findOneWithEagerRelationships(id)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalGroupMember : {}", id);
        approvalGroupMemberRepository
            .findById(id)
            .ifPresent(member ->
                ensureNotApprover(groupId(member), member.getUserId())
            );
        approvalGroupMemberRepository.deleteById(id);
    }

    private void validate(ApprovalGroupMember member) {
        Long groupId = groupId(member);
        if (groupId == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn nhóm ký duyệt",
                ENTITY_NAME,
                "grouprequired"
            );
        }
        String userId = member.getUserId();
        if (userId == null || userId.isBlank()) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn user",
                ENTITY_NAME,
                "userrequired"
            );
        }
        boolean duplicated = member.getId() == null
            ? approvalGroupMemberRepository.existsByApprovalGroupIdAndUserId(
                groupId,
                userId
            )
            : approvalGroupMemberRepository.existsByApprovalGroupIdAndUserIdAndIdNot(
                groupId,
                userId,
                member.getId()
            );
        if (duplicated) {
            throw ApprovalSupport.badRequest(
                "User " + userId + " đã có trong nhóm",
                ENTITY_NAME,
                "userexists"
            );
        }
    }

    /** Doi user hoac doi nhom cua thanh vien dang la nguoi duyet o mot buoc ky thi khong cho phep. */
    private void ensureNotApproverWhenChanged(
        Long oldGroupId,
        String oldUserId,
        ApprovalGroupMember updated
    ) {
        boolean changed =
            !Objects.equals(oldGroupId, groupId(updated)) ||
            !Objects.equals(oldUserId, updated.getUserId());
        if (changed) {
            ensureNotApprover(oldGroupId, oldUserId);
        }
    }

    private void ensureNotApprover(Long groupId, String userId) {
        if (
            groupId != null &&
            userId != null &&
            approvalScenarioStepRepository.existsByApprovalGroupIdAndApproverUserId(
                groupId,
                userId
            )
        ) {
            throw ApprovalSupport.conflict(
                "User " +
                userId +
                " đang là người duyệt của nhóm này trong kịch bản người duyệt, hãy đổi người duyệt ở kịch bản trước"
            );
        }
    }

    private static Long groupId(ApprovalGroupMember member) {
        return member.getApprovalGroup() == null
            ? null
            : member.getApprovalGroup().getId();
    }
}

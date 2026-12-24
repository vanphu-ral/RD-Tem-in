package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.repository.ApprovalGroupRepository;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalGroupService;
import com.mycompany.myapp.service.ApprovalSupport;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import com.mycompany.myapp.service.mapper.ApprovalGroupMapper;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalGroup}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalGroupServiceImpl implements ApprovalGroupService {

    private static final String ENTITY_NAME = "approvalGroup";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalGroupServiceImpl.class
    );

    private final ApprovalGroupRepository approvalGroupRepository;

    private final ApprovalScenarioStepRepository approvalScenarioStepRepository;

    private final ApprovalGroupMapper approvalGroupMapper;

    private final ApprovalSupport approvalSupport;

    public ApprovalGroupServiceImpl(
        ApprovalGroupRepository approvalGroupRepository,
        ApprovalScenarioStepRepository approvalScenarioStepRepository,
        ApprovalGroupMapper approvalGroupMapper,
        ApprovalSupport approvalSupport
    ) {
        this.approvalGroupRepository = approvalGroupRepository;
        this.approvalScenarioStepRepository = approvalScenarioStepRepository;
        this.approvalGroupMapper = approvalGroupMapper;
        this.approvalSupport = approvalSupport;
    }

    @Override
    public ApprovalGroupDTO save(ApprovalGroupDTO approvalGroupDTO) {
        log.debug("Request to save ApprovalGroup : {}", approvalGroupDTO);
        ApprovalGroup approvalGroup = approvalGroupMapper.toEntity(
            approvalGroupDTO
        );
        approvalGroup.setCreatedAt(approvalSupport.now());
        approvalGroup.setCreatedBy(approvalSupport.currentUser());
        approvalGroup.setUpdatedAt(null);
        approvalGroup.setUpdatedBy(null);
        validate(approvalGroup);
        approvalGroup = approvalGroupRepository.save(approvalGroup);
        return approvalGroupMapper.toDto(approvalGroup);
    }

    @Override
    public ApprovalGroupDTO update(ApprovalGroupDTO approvalGroupDTO) {
        log.debug("Request to update ApprovalGroup : {}", approvalGroupDTO);
        ApprovalGroup existing = approvalGroupRepository
            .findById(approvalGroupDTO.getId())
            .orElseThrow(() ->
                ApprovalSupport.badRequest(
                    "Không tìm thấy nhóm ký duyệt",
                    ENTITY_NAME,
                    "idnotfound"
                )
            );
        ApprovalGroup approvalGroup = approvalGroupMapper.toEntity(
            approvalGroupDTO
        );
        approvalGroup.setCreatedAt(existing.getCreatedAt());
        approvalGroup.setCreatedBy(existing.getCreatedBy());
        approvalGroup.setUpdatedAt(approvalSupport.now());
        approvalGroup.setUpdatedBy(approvalSupport.currentUser());
        validate(approvalGroup);
        approvalGroup = approvalGroupRepository.save(approvalGroup);
        return approvalGroupMapper.toDto(approvalGroup);
    }

    @Override
    public Optional<ApprovalGroupDTO> partialUpdate(
        ApprovalGroupDTO approvalGroupDTO
    ) {
        log.debug(
            "Request to partially update ApprovalGroup : {}",
            approvalGroupDTO
        );

        return approvalGroupRepository
            .findById(approvalGroupDTO.getId())
            .map(existingApprovalGroup -> {
                // partialUpdate khong duoc ghi de thong tin tao ban ghi
                Instant createdAt = existingApprovalGroup.getCreatedAt();
                String createdBy = existingApprovalGroup.getCreatedBy();
                approvalGroupMapper.partialUpdate(
                    existingApprovalGroup,
                    approvalGroupDTO
                );
                existingApprovalGroup.setCreatedAt(createdAt);
                existingApprovalGroup.setCreatedBy(createdBy);
                existingApprovalGroup.setUpdatedAt(approvalSupport.now());
                existingApprovalGroup.setUpdatedBy(
                    approvalSupport.currentUser()
                );
                validate(existingApprovalGroup);
                return existingApprovalGroup;
            })
            .map(approvalGroupRepository::save)
            .map(approvalGroupMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<ApprovalGroupDTO> findAll(Pageable pageable) {
        log.debug("Request to get all ApprovalGroups");
        return approvalGroupRepository
            .findAll(pageable)
            .map(approvalGroupMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalGroupDTO> findOne(Long id) {
        log.debug("Request to get ApprovalGroup : {}", id);
        return approvalGroupRepository
            .findById(id)
            .map(approvalGroupMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalGroup : {}", id);
        if (approvalScenarioStepRepository.existsByApprovalGroupId(id)) {
            throw ApprovalSupport.conflict(
                "Nhóm ký duyệt đang được dùng trong kịch bản người duyệt, hãy gỡ nhóm khỏi kịch bản trước khi xoá"
            );
        }
        // Thanh vien cua nhom duoc DB xoa theo (ON DELETE CASCADE)
        approvalGroupRepository.deleteById(id);
    }

    private void validate(ApprovalGroup approvalGroup) {
        String name = approvalGroup.getName();
        if (name == null || name.isBlank()) {
            throw ApprovalSupport.badRequest(
                "Tên nhóm không được để trống",
                ENTITY_NAME,
                "namerequired"
            );
        }
        boolean duplicated = approvalGroup.getId() == null
            ? approvalGroupRepository.existsByName(name)
            : approvalGroupRepository.existsByNameAndIdNot(
                name,
                approvalGroup.getId()
            );
        if (duplicated) {
            throw ApprovalSupport.badRequest(
                "Tên nhóm '" + name + "' đã tồn tại",
                ENTITY_NAME,
                "nameexists"
            );
        }
    }
}

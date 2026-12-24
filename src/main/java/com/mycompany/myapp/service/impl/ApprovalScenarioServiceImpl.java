package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.domain.enumeration.ApprovalScenarioStatus;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.service.ApprovalScenarioService;
import com.mycompany.myapp.service.ApprovalSupport;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioMapper;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalScenario}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalScenarioServiceImpl implements ApprovalScenarioService {

    private static final String ENTITY_NAME = "approvalScenario";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioServiceImpl.class
    );

    private final ApprovalScenarioRepository approvalScenarioRepository;

    private final ApprovalScenarioMapper approvalScenarioMapper;

    private final ApprovalSupport approvalSupport;

    public ApprovalScenarioServiceImpl(
        ApprovalScenarioRepository approvalScenarioRepository,
        ApprovalScenarioMapper approvalScenarioMapper,
        ApprovalSupport approvalSupport
    ) {
        this.approvalScenarioRepository = approvalScenarioRepository;
        this.approvalScenarioMapper = approvalScenarioMapper;
        this.approvalSupport = approvalSupport;
    }

    @Override
    public ApprovalScenarioDTO save(ApprovalScenarioDTO approvalScenarioDTO) {
        log.debug("Request to save ApprovalScenario : {}", approvalScenarioDTO);
        ApprovalScenario approvalScenario = approvalScenarioMapper.toEntity(
            approvalScenarioDTO
        );
        if (approvalScenario.getStatus() == null) {
            approvalScenario.setStatus(ApprovalScenarioStatus.ACTIVE);
        }
        approvalScenario.setCreatedAt(approvalSupport.now());
        approvalScenario.setCreatedBy(approvalSupport.currentUser());
        approvalScenario.setUpdatedAt(null);
        approvalScenario.setUpdatedBy(null);
        validate(approvalScenario);
        approvalScenario = approvalScenarioRepository.save(approvalScenario);
        return approvalScenarioMapper.toDto(approvalScenario);
    }

    @Override
    public ApprovalScenarioDTO update(ApprovalScenarioDTO approvalScenarioDTO) {
        log.debug(
            "Request to update ApprovalScenario : {}",
            approvalScenarioDTO
        );
        ApprovalScenario existing = approvalScenarioRepository
            .findById(approvalScenarioDTO.getId())
            .orElseThrow(() ->
                ApprovalSupport.badRequest(
                    "Không tìm thấy kịch bản người duyệt",
                    ENTITY_NAME,
                    "idnotfound"
                )
            );
        ApprovalScenario approvalScenario = approvalScenarioMapper.toEntity(
            approvalScenarioDTO
        );
        if (approvalScenario.getStatus() == null) {
            approvalScenario.setStatus(existing.getStatus());
        }
        approvalScenario.setCreatedAt(existing.getCreatedAt());
        approvalScenario.setCreatedBy(existing.getCreatedBy());
        approvalScenario.setUpdatedAt(approvalSupport.now());
        approvalScenario.setUpdatedBy(approvalSupport.currentUser());
        validate(approvalScenario);
        approvalScenario = approvalScenarioRepository.save(approvalScenario);
        return approvalScenarioMapper.toDto(approvalScenario);
    }

    @Override
    public Optional<ApprovalScenarioDTO> partialUpdate(
        ApprovalScenarioDTO approvalScenarioDTO
    ) {
        log.debug(
            "Request to partially update ApprovalScenario : {}",
            approvalScenarioDTO
        );

        return approvalScenarioRepository
            .findById(approvalScenarioDTO.getId())
            .map(existingApprovalScenario -> {
                // partialUpdate khong duoc ghi de thong tin tao ban ghi
                Instant createdAt = existingApprovalScenario.getCreatedAt();
                String createdBy = existingApprovalScenario.getCreatedBy();
                approvalScenarioMapper.partialUpdate(
                    existingApprovalScenario,
                    approvalScenarioDTO
                );
                existingApprovalScenario.setCreatedAt(createdAt);
                existingApprovalScenario.setCreatedBy(createdBy);
                existingApprovalScenario.setUpdatedAt(approvalSupport.now());
                existingApprovalScenario.setUpdatedBy(
                    approvalSupport.currentUser()
                );
                validate(existingApprovalScenario);
                return existingApprovalScenario;
            })
            .map(approvalScenarioRepository::save)
            .map(approvalScenarioMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<ApprovalScenarioDTO> findAll(Pageable pageable) {
        log.debug("Request to get all ApprovalScenarios");
        return approvalScenarioRepository
            .findAll(pageable)
            .map(approvalScenarioMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalScenarioDTO> findOne(Long id) {
        log.debug("Request to get ApprovalScenario : {}", id);
        return approvalScenarioRepository
            .findById(id)
            .map(approvalScenarioMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalScenario : {}", id);
        // Kho va buoc ky cua kich ban duoc DB xoa theo (ON DELETE CASCADE)
        approvalScenarioRepository.deleteById(id);
    }

    private void validate(ApprovalScenario approvalScenario) {
        String name = approvalScenario.getName();
        if (name == null || name.isBlank()) {
            throw ApprovalSupport.badRequest(
                "Tên kịch bản không được để trống",
                ENTITY_NAME,
                "namerequired"
            );
        }
        boolean duplicated = approvalScenario.getId() == null
            ? approvalScenarioRepository.existsByName(name)
            : approvalScenarioRepository.existsByNameAndIdNot(
                name,
                approvalScenario.getId()
            );
        if (duplicated) {
            throw ApprovalSupport.badRequest(
                "Tên kịch bản '" + name + "' đã tồn tại",
                ENTITY_NAME,
                "nameexists"
            );
        }
    }
}

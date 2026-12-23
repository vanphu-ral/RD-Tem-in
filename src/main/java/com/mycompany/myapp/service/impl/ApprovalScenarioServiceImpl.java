package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.service.ApprovalScenarioService;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioMapper;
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

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioServiceImpl.class
    );

    private final ApprovalScenarioRepository approvalScenarioRepository;

    private final ApprovalScenarioMapper approvalScenarioMapper;

    public ApprovalScenarioServiceImpl(
        ApprovalScenarioRepository approvalScenarioRepository,
        ApprovalScenarioMapper approvalScenarioMapper
    ) {
        this.approvalScenarioRepository = approvalScenarioRepository;
        this.approvalScenarioMapper = approvalScenarioMapper;
    }

    @Override
    public ApprovalScenarioDTO save(ApprovalScenarioDTO approvalScenarioDTO) {
        log.debug("Request to save ApprovalScenario : {}", approvalScenarioDTO);
        ApprovalScenario approvalScenario = approvalScenarioMapper.toEntity(
            approvalScenarioDTO
        );
        approvalScenario = approvalScenarioRepository.save(approvalScenario);
        return approvalScenarioMapper.toDto(approvalScenario);
    }

    @Override
    public ApprovalScenarioDTO update(ApprovalScenarioDTO approvalScenarioDTO) {
        log.debug(
            "Request to update ApprovalScenario : {}",
            approvalScenarioDTO
        );
        ApprovalScenario approvalScenario = approvalScenarioMapper.toEntity(
            approvalScenarioDTO
        );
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
                approvalScenarioMapper.partialUpdate(
                    existingApprovalScenario,
                    approvalScenarioDTO
                );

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
        approvalScenarioRepository.deleteById(id);
    }
}

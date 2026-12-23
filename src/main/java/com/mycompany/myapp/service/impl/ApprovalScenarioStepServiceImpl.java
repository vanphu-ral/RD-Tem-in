package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalScenarioStep;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalScenarioStepService;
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

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioStepServiceImpl.class
    );

    private final ApprovalScenarioStepRepository approvalScenarioStepRepository;

    private final ApprovalScenarioStepMapper approvalScenarioStepMapper;

    public ApprovalScenarioStepServiceImpl(
        ApprovalScenarioStepRepository approvalScenarioStepRepository,
        ApprovalScenarioStepMapper approvalScenarioStepMapper
    ) {
        this.approvalScenarioStepRepository = approvalScenarioStepRepository;
        this.approvalScenarioStepMapper = approvalScenarioStepMapper;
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
        approvalScenarioStep = approvalScenarioStepRepository.save(
            approvalScenarioStep
        );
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
        approvalScenarioStep = approvalScenarioStepRepository.save(
            approvalScenarioStep
        );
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

                return existingApprovalScenarioStep;
            })
            .map(approvalScenarioStepRepository::save)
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
        approvalScenarioStepRepository.deleteById(id);
    }
}

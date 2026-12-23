package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.service.ApprovalScenarioAreaService;
import com.mycompany.myapp.service.dto.ApprovalScenarioAreaDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioAreaMapper;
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
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalScenarioArea}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalScenarioAreaServiceImpl
    implements ApprovalScenarioAreaService {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioAreaServiceImpl.class
    );

    private final ApprovalScenarioAreaRepository approvalScenarioAreaRepository;

    private final ApprovalScenarioAreaMapper approvalScenarioAreaMapper;

    public ApprovalScenarioAreaServiceImpl(
        ApprovalScenarioAreaRepository approvalScenarioAreaRepository,
        ApprovalScenarioAreaMapper approvalScenarioAreaMapper
    ) {
        this.approvalScenarioAreaRepository = approvalScenarioAreaRepository;
        this.approvalScenarioAreaMapper = approvalScenarioAreaMapper;
    }

    @Override
    public ApprovalScenarioAreaDTO save(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    ) {
        log.debug(
            "Request to save ApprovalScenarioArea : {}",
            approvalScenarioAreaDTO
        );
        ApprovalScenarioArea approvalScenarioArea =
            approvalScenarioAreaMapper.toEntity(approvalScenarioAreaDTO);
        approvalScenarioArea = approvalScenarioAreaRepository.save(
            approvalScenarioArea
        );
        return approvalScenarioAreaMapper.toDto(approvalScenarioArea);
    }

    @Override
    public ApprovalScenarioAreaDTO update(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    ) {
        log.debug(
            "Request to update ApprovalScenarioArea : {}",
            approvalScenarioAreaDTO
        );
        ApprovalScenarioArea approvalScenarioArea =
            approvalScenarioAreaMapper.toEntity(approvalScenarioAreaDTO);
        approvalScenarioArea = approvalScenarioAreaRepository.save(
            approvalScenarioArea
        );
        return approvalScenarioAreaMapper.toDto(approvalScenarioArea);
    }

    @Override
    public Optional<ApprovalScenarioAreaDTO> partialUpdate(
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO
    ) {
        log.debug(
            "Request to partially update ApprovalScenarioArea : {}",
            approvalScenarioAreaDTO
        );

        return approvalScenarioAreaRepository
            .findById(approvalScenarioAreaDTO.getId())
            .map(existingApprovalScenarioArea -> {
                approvalScenarioAreaMapper.partialUpdate(
                    existingApprovalScenarioArea,
                    approvalScenarioAreaDTO
                );

                return existingApprovalScenarioArea;
            })
            .map(approvalScenarioAreaRepository::save)
            .map(approvalScenarioAreaMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<ApprovalScenarioAreaDTO> findAll() {
        log.debug("Request to get all ApprovalScenarioAreas");
        return approvalScenarioAreaRepository
            .findAll()
            .stream()
            .map(approvalScenarioAreaMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    public Page<ApprovalScenarioAreaDTO> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return approvalScenarioAreaRepository
            .findAllWithEagerRelationships(pageable)
            .map(approvalScenarioAreaMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalScenarioAreaDTO> findOne(Long id) {
        log.debug("Request to get ApprovalScenarioArea : {}", id);
        return approvalScenarioAreaRepository
            .findOneWithEagerRelationships(id)
            .map(approvalScenarioAreaMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalScenarioArea : {}", id);
        approvalScenarioAreaRepository.deleteById(id);
    }
}

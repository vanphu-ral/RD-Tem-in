package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.repository.partner3.AreaRepository;
import com.mycompany.myapp.service.ApprovalScenarioAreaService;
import com.mycompany.myapp.service.ApprovalSupport;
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

    private static final String ENTITY_NAME = "approvalScenarioArea";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioAreaServiceImpl.class
    );

    private final ApprovalScenarioAreaRepository approvalScenarioAreaRepository;

    private final ApprovalScenarioAreaMapper approvalScenarioAreaMapper;

    /** Bang areas nam tren datasource partner3. */
    private final AreaRepository areaRepository;

    private final ApprovalSupport approvalSupport;

    public ApprovalScenarioAreaServiceImpl(
        ApprovalScenarioAreaRepository approvalScenarioAreaRepository,
        ApprovalScenarioAreaMapper approvalScenarioAreaMapper,
        AreaRepository areaRepository,
        ApprovalSupport approvalSupport
    ) {
        this.approvalScenarioAreaRepository = approvalScenarioAreaRepository;
        this.approvalScenarioAreaMapper = approvalScenarioAreaMapper;
        this.areaRepository = areaRepository;
        this.approvalSupport = approvalSupport;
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
        validate(approvalScenarioArea);
        approvalScenarioArea = approvalScenarioAreaRepository.save(
            approvalScenarioArea
        );
        approvalSupport.touchScenario(scenarioId(approvalScenarioArea));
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
        validate(approvalScenarioArea);
        approvalScenarioArea = approvalScenarioAreaRepository.save(
            approvalScenarioArea
        );
        approvalSupport.touchScenario(scenarioId(approvalScenarioArea));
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

        Optional<ApprovalScenarioAreaDTO> result =
            approvalScenarioAreaRepository
                .findById(approvalScenarioAreaDTO.getId())
                .map(existingApprovalScenarioArea -> {
                    approvalScenarioAreaMapper.partialUpdate(
                        existingApprovalScenarioArea,
                        approvalScenarioAreaDTO
                    );
                    validate(existingApprovalScenarioArea);
                    return existingApprovalScenarioArea;
                })
                .map(approvalScenarioAreaRepository::save)
                .map(approvalScenarioAreaMapper::toDto);
        result.ifPresent(dto ->
            approvalSupport.touchScenarioByAreaId(dto.getId())
        );
        return result;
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
        approvalSupport.touchScenarioByAreaId(id);
        // Buoc ky cua kho duoc DB xoa theo (ON DELETE CASCADE)
        approvalScenarioAreaRepository.deleteById(id);
    }

    private void validate(ApprovalScenarioArea area) {
        if (scenarioId(area) == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn kịch bản",
                ENTITY_NAME,
                "scenariorequired"
            );
        }
        if (area.getAreaId() == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn kho",
                ENTITY_NAME,
                "arearequired"
            );
        }
        if (area.getApplyAs() == null) {
            throw ApprovalSupport.badRequest(
                "Chưa chọn kho áp dụng khi là kho nhận hay kho xuất",
                ENTITY_NAME,
                "applyasrequired"
            );
        }
        if (!areaRepository.existsById(area.getAreaId())) {
            throw ApprovalSupport.badRequest(
                "Kho id " + area.getAreaId() + " không tồn tại",
                ENTITY_NAME,
                "areanotfound"
            );
        }
        approvalScenarioAreaRepository
            .findFirstByAreaIdAndApplyAsAndIdNot(
                area.getAreaId(),
                area.getApplyAs(),
                ApprovalSupport.idOrNone(area.getId())
            )
            .ifPresent(other -> {
                String scenarioName = other.getApprovalScenario() == null
                    ? ""
                    : " '" + other.getApprovalScenario().getName() + "'";
                throw ApprovalSupport.badRequest(
                    "Kho id " +
                    area.getAreaId() +
                    " (" +
                    ApprovalSupport.applyAsLabel(area.getApplyAs()) +
                    ") đã được gán cho kịch bản" +
                    scenarioName,
                    ENTITY_NAME,
                    "areaexists"
                );
            });
    }

    private static Long scenarioId(ApprovalScenarioArea area) {
        return area.getApprovalScenario() == null
            ? null
            : area.getApprovalScenario().getId();
    }
}

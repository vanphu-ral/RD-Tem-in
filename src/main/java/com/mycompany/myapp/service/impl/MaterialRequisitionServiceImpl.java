package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.service.MaterialRequisitionService;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapper;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.MaterialRequisition}.
 */
@Service
@Transactional("partner5TransactionManager")
public class MaterialRequisitionServiceImpl
    implements MaterialRequisitionService {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionServiceImpl.class
    );

    private final MaterialRequisitionRepository materialRequisitionRepository;

    private final MaterialRequisitionMapper materialRequisitionMapper;

    public MaterialRequisitionServiceImpl(
        MaterialRequisitionRepository materialRequisitionRepository,
        MaterialRequisitionMapper materialRequisitionMapper
    ) {
        this.materialRequisitionRepository = materialRequisitionRepository;
        this.materialRequisitionMapper = materialRequisitionMapper;
    }

    @Override
    public MaterialRequisitionDTO save(
        MaterialRequisitionDTO materialRequisitionDTO
    ) {
        log.debug(
            "Request to save MaterialRequisition : {}",
            materialRequisitionDTO
        );
        MaterialRequisition materialRequisition =
            materialRequisitionMapper.toEntity(materialRequisitionDTO);
        materialRequisition = materialRequisitionRepository.save(
            materialRequisition
        );
        return materialRequisitionMapper.toDto(materialRequisition);
    }

    @Override
    public MaterialRequisitionDTO update(
        MaterialRequisitionDTO materialRequisitionDTO
    ) {
        log.debug(
            "Request to update MaterialRequisition : {}",
            materialRequisitionDTO
        );
        MaterialRequisition materialRequisition =
            materialRequisitionMapper.toEntity(materialRequisitionDTO);
        materialRequisition = materialRequisitionRepository.save(
            materialRequisition
        );
        return materialRequisitionMapper.toDto(materialRequisition);
    }

    @Override
    public Optional<MaterialRequisitionDTO> partialUpdate(
        MaterialRequisitionDTO materialRequisitionDTO
    ) {
        log.debug(
            "Request to partially update MaterialRequisition : {}",
            materialRequisitionDTO
        );

        return materialRequisitionRepository
            .findById(materialRequisitionDTO.getId())
            .map(existingMaterialRequisition -> {
                materialRequisitionMapper.partialUpdate(
                    existingMaterialRequisition,
                    materialRequisitionDTO
                );

                return existingMaterialRequisition;
            })
            .map(materialRequisitionRepository::save)
            .map(materialRequisitionMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<MaterialRequisitionDTO> findOne(Long id) {
        log.debug("Request to get MaterialRequisition : {}", id);
        return materialRequisitionRepository
            .findById(id)
            .map(materialRequisitionMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete MaterialRequisition : {}", id);
        materialRequisitionRepository.deleteById(id);
    }
}

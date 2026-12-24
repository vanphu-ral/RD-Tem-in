package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.MaterialRequisitionDetail;
import com.mycompany.myapp.repository.MaterialRequisitionDetailRepository;
import com.mycompany.myapp.service.MaterialRequisitionDetailService;
import com.mycompany.myapp.service.dto.MaterialRequisitionDetailDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionDetailMapper;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.MaterialRequisitionDetail}.
 */
@Service
@Transactional("partner5TransactionManager")
public class MaterialRequisitionDetailServiceImpl
    implements MaterialRequisitionDetailService {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionDetailServiceImpl.class
    );

    private final MaterialRequisitionDetailRepository materialRequisitionDetailRepository;

    private final MaterialRequisitionDetailMapper materialRequisitionDetailMapper;

    public MaterialRequisitionDetailServiceImpl(
        MaterialRequisitionDetailRepository materialRequisitionDetailRepository,
        MaterialRequisitionDetailMapper materialRequisitionDetailMapper
    ) {
        this.materialRequisitionDetailRepository =
            materialRequisitionDetailRepository;
        this.materialRequisitionDetailMapper = materialRequisitionDetailMapper;
    }

    @Override
    public MaterialRequisitionDetailDTO save(
        MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) {
        log.debug(
            "Request to save MaterialRequisitionDetail : {}",
            materialRequisitionDetailDTO
        );
        MaterialRequisitionDetail materialRequisitionDetail =
            materialRequisitionDetailMapper.toEntity(
                materialRequisitionDetailDTO
            );
        materialRequisitionDetail = materialRequisitionDetailRepository.save(
            materialRequisitionDetail
        );
        return materialRequisitionDetailMapper.toDto(materialRequisitionDetail);
    }

    @Override
    public MaterialRequisitionDetailDTO update(
        MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) {
        log.debug(
            "Request to update MaterialRequisitionDetail : {}",
            materialRequisitionDetailDTO
        );
        MaterialRequisitionDetail materialRequisitionDetail =
            materialRequisitionDetailMapper.toEntity(
                materialRequisitionDetailDTO
            );
        materialRequisitionDetail = materialRequisitionDetailRepository.save(
            materialRequisitionDetail
        );
        return materialRequisitionDetailMapper.toDto(materialRequisitionDetail);
    }

    @Override
    public Optional<MaterialRequisitionDetailDTO> partialUpdate(
        MaterialRequisitionDetailDTO materialRequisitionDetailDTO
    ) {
        log.debug(
            "Request to partially update MaterialRequisitionDetail : {}",
            materialRequisitionDetailDTO
        );

        return materialRequisitionDetailRepository
            .findById(materialRequisitionDetailDTO.getId())
            .map(existingMaterialRequisitionDetail -> {
                materialRequisitionDetailMapper.partialUpdate(
                    existingMaterialRequisitionDetail,
                    materialRequisitionDetailDTO
                );

                return existingMaterialRequisitionDetail;
            })
            .map(materialRequisitionDetailRepository::save)
            .map(materialRequisitionDetailMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<MaterialRequisitionDetailDTO> findAll(Pageable pageable) {
        log.debug("Request to get all MaterialRequisitionDetails");
        return materialRequisitionDetailRepository
            .findAll(pageable)
            .map(materialRequisitionDetailMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<MaterialRequisitionDetailDTO> findOne(Long id) {
        log.debug("Request to get MaterialRequisitionDetail : {}", id);
        return materialRequisitionDetailRepository
            .findById(id)
            .map(materialRequisitionDetailMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete MaterialRequisitionDetail : {}", id);
        materialRequisitionDetailRepository.deleteById(id);
    }
}

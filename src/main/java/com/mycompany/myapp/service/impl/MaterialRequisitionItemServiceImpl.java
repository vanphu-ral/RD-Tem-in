package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.service.MaterialRequisitionItemService;
import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionItemMapper;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.MaterialRequisitionItem}.
 */
@Service
@Transactional("partner5TransactionManager")
public class MaterialRequisitionItemServiceImpl
    implements MaterialRequisitionItemService {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionItemServiceImpl.class
    );

    private final MaterialRequisitionItemRepository materialRequisitionItemRepository;

    private final MaterialRequisitionItemMapper materialRequisitionItemMapper;

    public MaterialRequisitionItemServiceImpl(
        MaterialRequisitionItemRepository materialRequisitionItemRepository,
        MaterialRequisitionItemMapper materialRequisitionItemMapper
    ) {
        this.materialRequisitionItemRepository =
            materialRequisitionItemRepository;
        this.materialRequisitionItemMapper = materialRequisitionItemMapper;
    }

    @Override
    public MaterialRequisitionItemDTO save(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) {
        log.debug(
            "Request to save MaterialRequisitionItem : {}",
            materialRequisitionItemDTO
        );
        MaterialRequisitionItem materialRequisitionItem =
            materialRequisitionItemMapper.toEntity(materialRequisitionItemDTO);
        materialRequisitionItem = materialRequisitionItemRepository.save(
            materialRequisitionItem
        );
        return materialRequisitionItemMapper.toDto(materialRequisitionItem);
    }

    @Override
    public MaterialRequisitionItemDTO update(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) {
        log.debug(
            "Request to update MaterialRequisitionItem : {}",
            materialRequisitionItemDTO
        );
        MaterialRequisitionItem materialRequisitionItem =
            materialRequisitionItemMapper.toEntity(materialRequisitionItemDTO);
        materialRequisitionItem = materialRequisitionItemRepository.save(
            materialRequisitionItem
        );
        return materialRequisitionItemMapper.toDto(materialRequisitionItem);
    }

    @Override
    public Optional<MaterialRequisitionItemDTO> partialUpdate(
        MaterialRequisitionItemDTO materialRequisitionItemDTO
    ) {
        log.debug(
            "Request to partially update MaterialRequisitionItem : {}",
            materialRequisitionItemDTO
        );

        return materialRequisitionItemRepository
            .findById(materialRequisitionItemDTO.getId())
            .map(existingMaterialRequisitionItem -> {
                materialRequisitionItemMapper.partialUpdate(
                    existingMaterialRequisitionItem,
                    materialRequisitionItemDTO
                );

                return existingMaterialRequisitionItem;
            })
            .map(materialRequisitionItemRepository::save)
            .map(materialRequisitionItemMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<MaterialRequisitionItemDTO> findAll(Pageable pageable) {
        log.debug("Request to get all MaterialRequisitionItems");
        return materialRequisitionItemRepository
            .findAll(pageable)
            .map(materialRequisitionItemMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<MaterialRequisitionItemDTO> findOne(Long id) {
        log.debug("Request to get MaterialRequisitionItem : {}", id);
        return materialRequisitionItemRepository
            .findById(id)
            .map(materialRequisitionItemMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete MaterialRequisitionItem : {}", id);
        materialRequisitionItemRepository.deleteById(id);
    }
}

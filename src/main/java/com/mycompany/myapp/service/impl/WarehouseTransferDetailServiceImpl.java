package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.domain.WarehouseTransferDetail;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.repository.WarehouseTransferDetailRepository;
import com.mycompany.myapp.repository.WhtsMrRepository;
import com.mycompany.myapp.service.WarehouseTransferDetailService;
import com.mycompany.myapp.service.dto.WarehouseTransferDetailDTO;
import com.mycompany.myapp.service.dto.WarehouseTransferSummaryDTO;
import com.mycompany.myapp.service.mapper.WarehouseTransferDetailMapper;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.WarehouseTransferDetail}.
 */
@Service
@Transactional("partner5TransactionManager")
public class WarehouseTransferDetailServiceImpl
    implements WarehouseTransferDetailService {

    private static final String ENTITY_NAME = "warehouseTransferDetail";

    private final Logger log = LoggerFactory.getLogger(
        WarehouseTransferDetailServiceImpl.class
    );

    private final WarehouseTransferDetailRepository warehouseTransferDetailRepository;

    private final MaterialRequisitionRepository materialRequisitionRepository;

    private final MaterialRequisitionItemRepository materialRequisitionItemRepository;

    private final WhtsMrRepository whtsMrRepository;

    private final WarehouseTransferDetailMapper warehouseTransferDetailMapper;

    public WarehouseTransferDetailServiceImpl(
        WarehouseTransferDetailRepository warehouseTransferDetailRepository,
        MaterialRequisitionRepository materialRequisitionRepository,
        MaterialRequisitionItemRepository materialRequisitionItemRepository,
        WhtsMrRepository whtsMrRepository,
        WarehouseTransferDetailMapper warehouseTransferDetailMapper
    ) {
        this.warehouseTransferDetailRepository =
            warehouseTransferDetailRepository;
        this.materialRequisitionRepository = materialRequisitionRepository;
        this.materialRequisitionItemRepository =
            materialRequisitionItemRepository;
        this.whtsMrRepository = whtsMrRepository;
        this.warehouseTransferDetailMapper = warehouseTransferDetailMapper;
    }

    @Override
    public WarehouseTransferDetailDTO save(
        WarehouseTransferDetailDTO warehouseTransferDetailDTO
    ) {
        log.debug(
            "Request to save WarehouseTransferDetail : {}",
            warehouseTransferDetailDTO
        );
        WarehouseTransferDetail warehouseTransferDetail =
            warehouseTransferDetailMapper.toEntity(warehouseTransferDetailDTO);
        resolveRequisitionLink(warehouseTransferDetail);
        warehouseTransferDetail = warehouseTransferDetailRepository.save(
            warehouseTransferDetail
        );
        return warehouseTransferDetailMapper.toDto(warehouseTransferDetail);
    }

    @Override
    public WarehouseTransferDetailDTO update(
        WarehouseTransferDetailDTO warehouseTransferDetailDTO
    ) {
        log.debug(
            "Request to update WarehouseTransferDetail : {}",
            warehouseTransferDetailDTO
        );
        WarehouseTransferDetail warehouseTransferDetail =
            warehouseTransferDetailMapper.toEntity(warehouseTransferDetailDTO);
        resolveRequisitionLink(warehouseTransferDetail);
        warehouseTransferDetail = warehouseTransferDetailRepository.save(
            warehouseTransferDetail
        );
        return warehouseTransferDetailMapper.toDto(warehouseTransferDetail);
    }

    @Override
    public Optional<WarehouseTransferDetailDTO> partialUpdate(
        WarehouseTransferDetailDTO warehouseTransferDetailDTO
    ) {
        log.debug(
            "Request to partially update WarehouseTransferDetail : {}",
            warehouseTransferDetailDTO
        );

        return warehouseTransferDetailRepository
            .findById(warehouseTransferDetailDTO.getId())
            .map(existingWarehouseTransferDetail -> {
                if (
                    warehouseTransferDetailDTO.getMaterialRequisitionItemId() !=
                        null &&
                    warehouseTransferDetailDTO.getMaterialRequisitionId() ==
                    null
                ) {
                    // Chi doi dong vat tu: phieu se duoc lay lai theo dong moi
                    existingWarehouseTransferDetail.setMaterialRequisitionId(
                        null
                    );
                }
                warehouseTransferDetailMapper.partialUpdate(
                    existingWarehouseTransferDetail,
                    warehouseTransferDetailDTO
                );
                resolveRequisitionLink(existingWarehouseTransferDetail);

                return existingWarehouseTransferDetail;
            })
            .map(warehouseTransferDetailRepository::save)
            .map(warehouseTransferDetailMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<WarehouseTransferDetailDTO> findAll() {
        log.debug("Request to get all WarehouseTransferDetails");
        return warehouseTransferDetailRepository
            .findAll()
            .stream()
            .map(warehouseTransferDetailMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<WarehouseTransferDetailDTO> findOne(Long id) {
        log.debug("Request to get WarehouseTransferDetail : {}", id);
        return warehouseTransferDetailRepository
            .findById(id)
            .map(warehouseTransferDetailMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete WarehouseTransferDetail : {}", id);
        warehouseTransferDetailRepository.deleteById(id);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<WarehouseTransferSummaryDTO> getSummaryByRequestCode(
        String requestCode
    ) {
        log.debug(
            "Request a WarehouseTransfer summary for requestCode : {}",
            requestCode
        );
        return materialRequisitionRepository
            .findByRequestCode(requestCode)
            .map(requisition -> {
                Long sum =
                    warehouseTransferDetailRepository.sumInitialQuantityByMaterialRequisitionId(
                        requisition.getId()
                    );
                return new WarehouseTransferSummaryDTO(
                    requisition.getRequestCode(),
                    requisition.getSource(),
                    warehouseTransferDetailRepository.countByMaterialRequisitionId(
                        requisition.getId()
                    ),
                    sum != null ? sum : 0L
                );
            });
    }

    /**
     * Dien materialRequisitionId theo dong vat tu va kiem tra phieu thuoc phien dang luu.
     * Reel khong gan phieu nao (ca hai id deu null) van duoc luu.
     */
    private void resolveRequisitionLink(WarehouseTransferDetail detail) {
        Long itemId = detail.getMaterialRequisitionItemId();
        if (itemId != null) {
            MaterialRequisitionItem item = materialRequisitionItemRepository
                .findById(itemId)
                .orElseThrow(() ->
                    new BadRequestAlertException(
                        "Không tìm thấy dòng vật tư id " + itemId,
                        ENTITY_NAME,
                        "requisitionitemnotfound"
                    )
                );
            Long ownerId = item.getMaterialRequisition().getId();
            if (detail.getMaterialRequisitionId() == null) {
                detail.setMaterialRequisitionId(ownerId);
            } else if (!ownerId.equals(detail.getMaterialRequisitionId())) {
                throw new BadRequestAlertException(
                    "Dòng vật tư id " +
                    itemId +
                    " không thuộc phiếu đề nghị id " +
                    detail.getMaterialRequisitionId(),
                    ENTITY_NAME,
                    "requisitionitemmismatch"
                );
            }
        }

        Long requisitionId = detail.getMaterialRequisitionId();
        if (requisitionId == null) {
            return;
        }
        Long sessionId = detail.getWarehouseTransferSession() == null
            ? null
            : detail.getWarehouseTransferSession().getId();
        if (
            sessionId == null ||
            !whtsMrRepository.existsByWarehouseTransferSessionIdAndMaterialRequisitionId(
                sessionId,
                requisitionId
            )
        ) {
            throw new BadRequestAlertException(
                "Phiếu đề nghị id " +
                requisitionId +
                " không thuộc phiên chuyển kho id " +
                sessionId,
                ENTITY_NAME,
                "requisitionnotinsession"
            );
        }
    }
}

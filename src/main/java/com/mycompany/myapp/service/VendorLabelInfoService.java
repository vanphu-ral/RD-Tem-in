package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.DeliveryNotification;
import com.mycompany.myapp.domain.SapPor1R1;
import com.mycompany.myapp.domain.VendorLabelInfo;
import com.mycompany.myapp.repository.DeliveryNotificationRepository;
import com.mycompany.myapp.repository.PalletBoxMappingRepository;
import com.mycompany.myapp.repository.VendorLabelInfoRepository;
import com.mycompany.myapp.service.dto.VendorLabelInfoDTO;
import com.mycompany.myapp.service.dto.VendorLabelInfoUserData5SumDTO;
import com.mycompany.myapp.service.mapper.VendorLabelInfoMapper;
import java.time.Instant;
import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.VendorLabelInfo}.
 */
@Service
@Transactional("partner5TransactionManager")
public class VendorLabelInfoService {

    private static final Logger LOG = LoggerFactory.getLogger(
        VendorLabelInfoService.class
    );

    private final VendorLabelInfoRepository vendorLabelInfoRepository;

    private final VendorLabelInfoMapper vendorLabelInfoMapper;

    /** Đánh dấu đơn có thùng thay đổi → gửi tổng SL thực nhận sang gateway */
    private final ScanTotalChangeTracker scanTotalChangeTracker;

    private final PalletBoxMappingRepository palletBoxMappingRepository;

    private final DeliveryNotificationRepository deliveryNotificationRepository;

    public VendorLabelInfoService(
        VendorLabelInfoRepository vendorLabelInfoRepository,
        VendorLabelInfoMapper vendorLabelInfoMapper,
        ScanTotalChangeTracker scanTotalChangeTracker,
        PalletBoxMappingRepository palletBoxMappingRepository,
        DeliveryNotificationRepository deliveryNotificationRepository
    ) {
        this.vendorLabelInfoRepository = vendorLabelInfoRepository;
        this.vendorLabelInfoMapper = vendorLabelInfoMapper;
        this.scanTotalChangeTracker = scanTotalChangeTracker;
        this.palletBoxMappingRepository = palletBoxMappingRepository;
        this.deliveryNotificationRepository = deliveryNotificationRepository;
    }

    /**
     * Thùng có SL thuộc đơn → đơn New chuyển sang SCANNING (Đang nhập). Áp cho mọi luồng tạo /
     * sửa thùng (scan, khai báo tem không xác định, import, ...), không phụ thuộc frontend.
     */
    private void markOrderScanning(VendorLabelInfo vendorLabelInfo) {
        Long deliveryId = deliveryIdOf(vendorLabelInfo);
        Integer qty = vendorLabelInfo.getInitialQuantity();
        if (deliveryId != null && qty != null && qty > 0) {
            deliveryNotificationRepository.markScanningIfNew(deliveryId);
        }
    }

    /** Id đơn giao hàng của thùng (null nếu chưa gắn đơn) */
    private static Long deliveryIdOf(VendorLabelInfo vendorLabelInfo) {
        return vendorLabelInfo == null ||
            vendorLabelInfo.getDeliveryNotification() == null
            ? null
            : vendorLabelInfo.getDeliveryNotification().getId();
    }

    /**
     * Save a vendorLabelInfo.
     *
     * If a record with the same {@code reelId} already exists, it is updated with the new
     * {@code deliveryNotificationId} and {@code sapPor1Id} from the request body, and the
     * {@code updatedAt}/{@code updatedBy} audit fields are set from the request's
     * {@code createdBy}. Otherwise a new record is created.
     *
     * @param vendorLabelInfoDTO the entity to save.
     * @return the persisted entity.
     */
    public VendorLabelInfoDTO save(VendorLabelInfoDTO vendorLabelInfoDTO) {
        LOG.debug("Request to save VendorLabelInfo : {}", vendorLabelInfoDTO);

        String reelId = vendorLabelInfoDTO.getReelId();
        Optional<VendorLabelInfo> existing =
            vendorLabelInfoRepository.findByReelId(reelId);

        if (existing.isPresent()) {
            VendorLabelInfo vendorLabelInfo = existing.get();
            scanTotalChangeTracker.markChangedAfterCommit(
                deliveryIdOf(vendorLabelInfo)
            );
            // Update deliveryNotificationId and sapPor1Id from the new request body
            if (vendorLabelInfoDTO.getDeliveryNotificationId() != null) {
                DeliveryNotification dn = new DeliveryNotification();
                dn.setId(vendorLabelInfoDTO.getDeliveryNotificationId());
                vendorLabelInfo.setDeliveryNotification(dn);
            }
            if (vendorLabelInfoDTO.getSapPor1Id() != null) {
                SapPor1R1 sapPor1 = new SapPor1R1();
                sapPor1.setId(vendorLabelInfoDTO.getSapPor1Id());
                vendorLabelInfo.setSapPor1(sapPor1);
            }
            // Set audit fields: updatedAt = now, updatedBy = createdBy from request body
            vendorLabelInfo.setUpdatedAt(Instant.now());
            vendorLabelInfo.setUpdatedBy(vendorLabelInfoDTO.getCreatedBy());

            vendorLabelInfo = vendorLabelInfoRepository.save(vendorLabelInfo);
            scanTotalChangeTracker.markChangedAfterCommit(
                deliveryIdOf(vendorLabelInfo)
            );
            markOrderScanning(vendorLabelInfo);
            return vendorLabelInfoMapper.toDto(vendorLabelInfo);
        }

        // New record
        VendorLabelInfo vendorLabelInfo = vendorLabelInfoMapper.toEntity(
            vendorLabelInfoDTO
        );
        vendorLabelInfo = vendorLabelInfoRepository.save(vendorLabelInfo);
        scanTotalChangeTracker.markChangedAfterCommit(
            deliveryIdOf(vendorLabelInfo)
        );
        markOrderScanning(vendorLabelInfo);
        return vendorLabelInfoMapper.toDto(vendorLabelInfo);
    }

    /**
     * Update a vendorLabelInfo.
     *
     * @param vendorLabelInfoDTO the entity to save.
     * @return the persisted entity.
     */
    public VendorLabelInfoDTO update(VendorLabelInfoDTO vendorLabelInfoDTO) {
        LOG.debug("Request to update VendorLabelInfo : {}", vendorLabelInfoDTO);
        if (vendorLabelInfoDTO.getId() != null) {
            scanTotalChangeTracker.markChangedAfterCommit(
                vendorLabelInfoRepository
                    .findById(vendorLabelInfoDTO.getId())
                    .map(VendorLabelInfoService::deliveryIdOf)
                    .orElse(null)
            );
        }
        VendorLabelInfo vendorLabelInfo = vendorLabelInfoMapper.toEntity(
            vendorLabelInfoDTO
        );
        vendorLabelInfo = vendorLabelInfoRepository.save(vendorLabelInfo);
        scanTotalChangeTracker.markChangedAfterCommit(
            deliveryIdOf(vendorLabelInfo) != null
                ? deliveryIdOf(vendorLabelInfo)
                : vendorLabelInfoDTO.getDeliveryNotificationId()
        );
        markOrderScanning(vendorLabelInfo);
        return vendorLabelInfoMapper.toDto(vendorLabelInfo);
    }

    /**
     * Partially update a vendorLabelInfo.
     *
     * @param vendorLabelInfoDTO the entity to update partially.
     * @return the persisted entity.
     */
    public Optional<VendorLabelInfoDTO> partialUpdate(
        VendorLabelInfoDTO vendorLabelInfoDTO
    ) {
        LOG.debug(
            "Request to partially update VendorLabelInfo : {}",
            vendorLabelInfoDTO
        );

        return vendorLabelInfoRepository
            .findById(vendorLabelInfoDTO.getId())
            .map(existingVendorLabelInfo -> {
                scanTotalChangeTracker.markChangedAfterCommit(
                    deliveryIdOf(existingVendorLabelInfo)
                );
                vendorLabelInfoMapper.partialUpdate(
                    existingVendorLabelInfo,
                    vendorLabelInfoDTO
                );

                return existingVendorLabelInfo;
            })
            .map(vendorLabelInfoRepository::save)
            .map(saved -> {
                scanTotalChangeTracker.markChangedAfterCommit(
                    deliveryIdOf(saved)
                );
                markOrderScanning(saved);
                return saved;
            })
            .map(vendorLabelInfoMapper::toDto);
    }

    /**
     * Get all the vendorLabelInfos.
     *
     * @return the list of entities.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<VendorLabelInfoDTO> findAll() {
        LOG.debug("Request to get all VendorLabelInfos");
        return vendorLabelInfoRepository
            .findAll()
            .stream()
            .map(vendorLabelInfoMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    /**
     * Get one vendorLabelInfo by id.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<VendorLabelInfoDTO> findOne(Long id) {
        LOG.debug("Request to get VendorLabelInfo : {}", id);
        return vendorLabelInfoRepository
            .findById(id)
            .map(vendorLabelInfoMapper::toDto);
    }

    /**
     * Delete the vendorLabelInfo by id.
     *
     * @param id the id of the entity.
     */
    public void delete(Long id) {
        LOG.debug("Request to delete VendorLabelInfo : {}", id);
        Optional<VendorLabelInfo> existing = vendorLabelInfoRepository.findById(
            id
        );
        scanTotalChangeTracker.markChangedAfterCommit(
            existing.map(VendorLabelInfoService::deliveryIdOf).orElse(null)
        );
        // Gỡ thùng khỏi pallet (pallet_box_mapping) trước khi xóa thùng
        String reelId = existing.map(VendorLabelInfo::getReelId).orElse(null);
        if (reelId != null) {
            palletBoxMappingRepository.deleteAll(
                palletBoxMappingRepository.findByReelIdBoxIn(List.of(reelId))
            );
            palletBoxMappingRepository.flush();
        }
        vendorLabelInfoRepository.deleteById(id);
    }

    /**
     * Aggregate the {@code initial_quantity} per {@code sap_code} for records
     * whose {@code user_data_5} equals the given value.
     *
     * @param userData5 the value of {@code user_data_5} to filter on.
     * @return one {@link VendorLabelInfoUserData5SumDTO} per {@code sap_code},
     *         ordered by {@code sap_code} ascending.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<VendorLabelInfoUserData5SumDTO> sumInitialQuantityByUserData5(
        String userData5
    ) {
        LOG.debug(
            "Request to sum initial_quantity by sap_code for userData5 : {}",
            userData5
        );
        return vendorLabelInfoRepository.sumInitialQuantityByUserData5(
            userData5
        );
    }

    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<VendorLabelInfoDTO> findLabalInfoByQRCode(String vendorQrCode) {
        LOG.debug(
            "Request to get VendorLabelInfo list by vendorQrCode : {}",
            vendorQrCode
        );
        return vendorLabelInfoRepository
            .findByVendorQrCodeOrderByReelIdAsc(vendorQrCode)
            .stream()
            .map(vendorLabelInfoMapper::toDto)
            .collect(Collectors.toList());
    }

    /**
     * Scan nhanh: tìm thùng theo mã quét — khớp đúng ReelID trước, không có thì khớp chuỗi QR tem NCC.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<VendorLabelInfoDTO> lookupByCode(String code) {
        LOG.debug("Request to lookup VendorLabelInfo by code : {}", code);
        String value = code == null ? "" : code.trim();
        if (value.isEmpty()) {
            return List.of();
        }
        return vendorLabelInfoRepository
            .findByReelId(value)
            .map(v -> List.of(vendorLabelInfoMapper.toDto(v)))
            .orElseGet(() -> findLabalInfoByQRCode(value));
    }
}

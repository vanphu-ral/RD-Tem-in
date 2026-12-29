package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.repository.WarehouseTransferDetailRepository;
import com.mycompany.myapp.security.SecurityUtils;
import com.mycompany.myapp.service.dto.MaterialRequisitionFullDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapper;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Luu / doc / xoa phieu de nghi linh vat tu kem dong vat tu trong mot transaction partner5
 * (man "Tao de nghi linh vat tu").
 */
@Service
@Transactional("partner5TransactionManager")
public class MaterialRequisitionFullService {

    /** Trang thai nhap: mac dinh khi tao moi, va la trang thai duy nhat duoc xoa. */
    public static final String STATUS_DRAFT = "DRAFT";

    private static final String ENTITY_NAME = "materialRequisition";
    private static final String DEFAULT_SOURCE = "WMS";
    /** Phieu Planning gui sang (theo WO) khong qua phe duyet: luu la APPROVED, hien ngay o Xuat kho khuyen nghi */
    private static final String SOURCE_PLANNING = "PLANNING";
    private static final String STATUS_APPROVED = "APPROVED";
    private static final String SYSTEM_USER = "system";

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionFullService.class
    );

    private final MaterialRequisitionRepository requisitionRepository;
    private final MaterialRequisitionItemRepository itemRepository;
    private final WarehouseTransferDetailRepository detailRepository;
    private final MaterialRequisitionMapper requisitionMapper;

    public MaterialRequisitionFullService(
        MaterialRequisitionRepository requisitionRepository,
        MaterialRequisitionItemRepository itemRepository,
        WarehouseTransferDetailRepository detailRepository,
        MaterialRequisitionMapper requisitionMapper
    ) {
        this.requisitionRepository = requisitionRepository;
        this.itemRepository = itemRepository;
        this.detailRepository = detailRepository;
        this.requisitionMapper = requisitionMapper;
    }

    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public MaterialRequisitionFullDTO findOne(Long id) {
        log.debug("Request to get full MaterialRequisition : {}", id);
        MaterialRequisition requisition = getActive(id);
        return toDto(
            requisition,
            itemRepository.findByMaterialRequisitionIdOrderByIdAsc(id)
        );
    }

    /** Cac phieu kem dong vat tu theo dung thu tu ids; giu ca phieu da xoa mem de xem lai phien cu. */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<MaterialRequisitionFullDTO> findAllByIds(List<Long> ids) {
        List<MaterialRequisitionFullDTO> result = new ArrayList<>();
        for (Long id : ids) {
            requisitionRepository
                .findById(id)
                .ifPresent(requisition ->
                    result.add(
                        toDto(
                            requisition,
                            itemRepository.findByMaterialRequisitionIdOrderByIdAsc(
                                id
                            )
                        )
                    )
                );
        }
        return result;
    }

    /** Tao phieu moi. requestCode do client gui, de trong thi lay theo id. */
    public MaterialRequisitionFullDTO create(MaterialRequisitionFullDTO dto) {
        log.debug("Request to create full MaterialRequisition");
        MaterialRequisition requisition = requisitionMapper.toEntity(dto);
        requisition.setDeletedAt(null);
        requisition.setDeletedBy(null);
        requisition.setUpdatedAt(null);
        requisition.setUpdatedBy(null);
        requisition.setCreatedAt(Instant.now());
        if (isBlank(requisition.getCreatedBy())) {
            requisition.setCreatedBy(currentUser(null));
        }
        if (isBlank(requisition.getStatus())) {
            requisition.setStatus(STATUS_DRAFT);
        }
        if (isBlank(requisition.getSource())) {
            requisition.setSource(DEFAULT_SOURCE);
        }
        if (SOURCE_PLANNING.equals(requisition.getSource())) {
            requisition.setStatus(STATUS_APPROVED);
        }
        if (requisition.getCanceled() == null) {
            requisition.setCanceled("N");
        }
        applyTotals(requisition, dto.getItems());

        requisition.setRequestCode(
            validRequestCode(dto.getRequestCode(), null)
        );
        requisition = requisitionRepository.save(requisition);
        if (requisition.getRequestCode() == null) {
            // id chi co sau khi insert
            Long id = requisition.getId();
            requisition.setRequestCode(validRequestCode(id.toString(), id));
        }

        return toDto(
            requisition,
            saveItems(requisition, dto.getItems(), Map.of())
        );
    }

    /**
     * Luu lai phieu va danh sach dong. Truong header khong gui (null) thi giu nguyen;
     * dong khong con trong items bi xoa.
     */
    public MaterialRequisitionFullDTO update(
        Long id,
        MaterialRequisitionFullDTO dto
    ) {
        log.debug("Request to update full MaterialRequisition : {}", id);
        MaterialRequisition requisition = getActiveForUpdate(id);
        // Khong gui thi giu ma cu, gui chuoi rong thi xoa ma. Phai kiem tra trung truoc khi
        // sua entity, neu khong Hibernate flush ma moi xuong DB truoc cau truy van
        String requestCode = dto.getRequestCode() == null
            ? requisition.getRequestCode()
            : validRequestCode(dto.getRequestCode(), id);
        Instant createdAt = requisition.getCreatedAt();

        Map<Long, MaterialRequisitionItem> existing = new LinkedHashMap<>();
        itemRepository
            .findByMaterialRequisitionIdOrderByIdAsc(id)
            .forEach(item -> existing.put(item.getId(), item));

        dto.setId(id);
        requisitionMapper.partialUpdate(requisition, dto);
        requisition.setRequestCode(requestCode);
        requisition.setCreatedAt(createdAt);
        requisition.setDeletedAt(null);
        requisition.setDeletedBy(null);
        requisition.setUpdatedAt(Instant.now());
        requisition.setUpdatedBy(currentUser(dto.getUpdatedBy()));
        applyTotals(requisition, dto.getItems());
        requisition = requisitionRepository.save(requisition);

        List<MaterialRequisitionItem> saved = saveItems(
            requisition,
            dto.getItems(),
            existing
        );
        return toDto(requisition, saved);
    }

    /** Xoa mem phieu nhap; dong vat tu giu lai trong DB cung phieu. */
    public void deleteDraft(Long id) {
        log.debug("Request to delete draft MaterialRequisition : {}", id);
        MaterialRequisition requisition = getActiveForUpdate(id);
        if (!STATUS_DRAFT.equals(requisition.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Chỉ được xóa phiếu nháp, phiếu id " +
                id +
                " đang ở trạng thái " +
                requisition.getStatus()
            );
        }
        requisition.setDeletedAt(Instant.now());
        requisition.setDeletedBy(currentUser(null));
        requisitionRepository.save(requisition);
    }

    private List<MaterialRequisitionItem> saveItems(
        MaterialRequisition requisition,
        List<MaterialRequisitionFullDTO.Item> requestItems,
        Map<Long, MaterialRequisitionItem> existing
    ) {
        Map<Long, MaterialRequisitionItem> remaining = new LinkedHashMap<>(
            existing
        );
        List<MaterialRequisitionItem> result = new ArrayList<>();
        for (MaterialRequisitionFullDTO.Item dto : requestItems) {
            MaterialRequisitionItem item;
            if (dto.getId() == null) {
                item = new MaterialRequisitionItem().materialRequisition(
                    requisition
                );
            } else {
                // remove: id la, id cua phieu khac va id bi lap deu ra null
                item = remaining.remove(dto.getId());
                if (item == null) {
                    throw new BadRequestAlertException(
                        "Dòng vật tư id " +
                        dto.getId() +
                        " không thuộc phiếu này hoặc bị lặp",
                        ENTITY_NAME,
                        "iteminvalid"
                    );
                }
            }
            item.setItemCode(dto.getItemCode().trim());
            item.setItemName(dto.getItemName());
            item.setPartNumber(dto.getPartNumber());
            item.setUom(dto.getUom());
            item.setQuantity(dto.getQuantity());
            result.add(item);
        }

        if (!remaining.isEmpty()) {
            if (
                detailRepository.existsByMaterialRequisitionItemIdIn(
                    remaining.keySet()
                )
            ) {
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể bỏ dòng vật tư đã có chi tiết reel"
                );
            }
            itemRepository.deleteAll(remaining.values());
        }
        return itemRepository.saveAllAndFlush(result);
    }

    /** itemCount = so ma vat tu khac nhau; totalQuantity lam tron vi cot DB la so nguyen. */
    private static void applyTotals(
        MaterialRequisition requisition,
        List<MaterialRequisitionFullDTO.Item> items
    ) {
        BigDecimal total = items
            .stream()
            .map(MaterialRequisitionFullDTO.Item::getQuantity)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(0, RoundingMode.HALF_UP);
        if (total.compareTo(BigDecimal.valueOf(Integer.MAX_VALUE)) > 0) {
            throw new BadRequestAlertException(
                "Tổng số lượng vượt quá " + Integer.MAX_VALUE,
                ENTITY_NAME,
                "totalquantitytoolarge"
            );
        }
        requisition.setTotalQuantity(total.intValueExact());
        requisition.setItemCount(
            (int) items
                .stream()
                .map(item -> item.getItemCode().trim())
                .distinct()
                .count()
        );
    }

    /** Chuoi rong luu thanh null vi cot UNIQUE chi cho phep nhieu dong trong khi la null. */
    private String validRequestCode(String requestCode, Long requisitionId) {
        String code = isBlank(requestCode) ? null : requestCode.trim();
        if (
            code != null &&
            requisitionRepository.existsByRequestCodeAndIdNot(
                code,
                ApprovalSupport.idOrNone(requisitionId)
            )
        ) {
            throw new BadRequestAlertException(
                "Mã phiếu '" + code + "' đã tồn tại",
                ENTITY_NAME,
                "requestcodeexists"
            );
        }
        return code;
    }

    private MaterialRequisition getActive(Long id) {
        return requisitionRepository
            .findById(id)
            .filter(r -> r.getDeletedAt() == null)
            .orElseThrow(() -> notFound(id));
    }

    private MaterialRequisition getActiveForUpdate(Long id) {
        return requisitionRepository
            .findOneForUpdateById(id)
            .filter(r -> r.getDeletedAt() == null)
            .orElseThrow(() -> notFound(id));
    }

    private static ResponseStatusException notFound(Long id) {
        return new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Không tìm thấy phiếu đề nghị id " + id
        );
    }

    private MaterialRequisitionFullDTO toDto(
        MaterialRequisition requisition,
        List<MaterialRequisitionItem> items
    ) {
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        BeanUtils.copyProperties(requisitionMapper.toDto(requisition), dto);
        List<MaterialRequisitionFullDTO.Item> itemDtos = new ArrayList<>();
        for (MaterialRequisitionItem item : items) {
            MaterialRequisitionFullDTO.Item itemDto =
                new MaterialRequisitionFullDTO.Item();
            BeanUtils.copyProperties(item, itemDto);
            itemDtos.add(itemDto);
        }
        dto.setItems(itemDtos);
        return dto;
    }

    /** User dang nhap; chua dang nhap thi dung gia tri client gui, khong co nua thi "system". */
    private static String currentUser(String fallback) {
        return SecurityUtils.getCurrentUserLogin()
            .filter(login -> !isBlank(login) && !"anonymousUser".equals(login))
            .orElse(isBlank(fallback) ? SYSTEM_USER : fallback);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}

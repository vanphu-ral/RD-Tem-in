package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.ScanPallet;
import com.mycompany.myapp.domain.WarehouseTransferDetail;
import com.mycompany.myapp.domain.WarehouseTransferSession;
import com.mycompany.myapp.domain.WhtsMr;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.repository.PalletBoxMappingRepository;
import com.mycompany.myapp.repository.ScanPalletRepository;
import com.mycompany.myapp.repository.WarehouseTransferDetailRepository;
import com.mycompany.myapp.repository.WarehouseTransferSessionRepository;
import com.mycompany.myapp.repository.WhtsMrRepository;
import com.mycompany.myapp.service.dto.MaterialRequisitionProgressDTO;
import com.mycompany.myapp.service.dto.MaterialRequisitionSessionDTO;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * SL da xuat cua phieu de nghi linh, cong tu cac phien chuyen kho chua xoa. Bo ma tach
 * (comments SPLIT_FROM:...). Dong cu chua gan phieu (material_requisition_id null) tinh cho
 * phieu cua phien neu trung ma vat tu.
 */
@Service
@Transactional(value = "partner5TransactionManager", readOnly = true)
public class MaterialRequisitionTransferService {

    private static final String SOURCE_SAP = "SAP";

    private final MaterialRequisitionRepository requisitionRepository;
    private final MaterialRequisitionItemRepository itemRepository;
    private final WhtsMrRepository whtsMrRepository;
    private final WarehouseTransferSessionRepository sessionRepository;
    private final WarehouseTransferDetailRepository detailRepository;
    private final ScanPalletRepository scanPalletRepository;
    private final PalletBoxMappingRepository palletBoxMappingRepository;

    public MaterialRequisitionTransferService(
        MaterialRequisitionRepository requisitionRepository,
        MaterialRequisitionItemRepository itemRepository,
        WhtsMrRepository whtsMrRepository,
        WarehouseTransferSessionRepository sessionRepository,
        WarehouseTransferDetailRepository detailRepository,
        ScanPalletRepository scanPalletRepository,
        PalletBoxMappingRepository palletBoxMappingRepository
    ) {
        this.requisitionRepository = requisitionRepository;
        this.itemRepository = itemRepository;
        this.whtsMrRepository = whtsMrRepository;
        this.sessionRepository = sessionRepository;
        this.detailRepository = detailRepository;
        this.scanPalletRepository = scanPalletRepository;
        this.palletBoxMappingRepository = palletBoxMappingRepository;
    }

    /** Tien do cua nhieu phieu (ca trang danh sach) bang 3 cau truy van gop. */
    public List<MaterialRequisitionProgressDTO> findProgress(
        Collection<Long> ids
    ) {
        if (ids.isEmpty()) {
            return List.of();
        }
        // phieu -> ma vat tu -> SL yeu cau
        Map<Long, Map<String, BigDecimal>> required = new LinkedHashMap<>();
        ids.forEach(id -> required.put(id, new HashMap<>()));
        for (Object[] row : itemRepository.sumQuantityByItemCode(ids)) {
            required
                .get((Long) row[0])
                .merge(trim(row[1]), (BigDecimal) row[2], BigDecimal::add);
        }

        Map<Long, Map<String, BigDecimal>> exported = new HashMap<>();
        Map<Long, Long> boxes = new HashMap<>();
        for (Object[] row : detailRepository.sumExportedBySapCode(ids)) {
            Long id = (Long) row[0];
            String code = trim(row[1]);
            if (!required.get(id).containsKey(code)) {
                continue;
            }
            exported
                .computeIfAbsent(id, k -> new HashMap<>())
                .merge(
                    code,
                    BigDecimal.valueOf(((Number) row[2]).longValue()),
                    BigDecimal::add
                );
            boxes.merge(id, ((Number) row[3]).longValue(), Long::sum);
        }

        Map<Long, Long> sessions = new HashMap<>();
        for (Object[] row : whtsMrRepository.countActiveSessions(ids)) {
            sessions.put((Long) row[0], ((Number) row[1]).longValue());
        }

        List<MaterialRequisitionProgressDTO> result = new ArrayList<>();
        required.forEach((id, items) -> {
            Map<String, BigDecimal> done = exported.getOrDefault(id, Map.of());
            MaterialRequisitionProgressDTO dto =
                new MaterialRequisitionProgressDTO(id);
            items.forEach((code, quantity) -> {
                dto.setRequiredQuantity(
                    dto.getRequiredQuantity().add(quantity)
                );
                dto.setExportedQuantity(
                    dto
                        .getExportedQuantity()
                        .add(
                            done
                                .getOrDefault(code, BigDecimal.ZERO)
                                .min(quantity)
                        )
                );
            });
            dto.setBoxCount(boxes.getOrDefault(id, 0L));
            dto.setSessionCount(sessions.getOrDefault(id, 0L));
            result.add(dto);
        });
        return result;
    }

    /** Cac phien chua xoa cua phieu (cu nhat truoc) kem dong da xuat cua phieu do. */
    public List<MaterialRequisitionSessionDTO> findSessions(Long id) {
        List<WarehouseTransferSession> sessions =
            sessionRepository.findActiveByMaterialRequisitionId(id);
        if (sessions.isEmpty()) {
            return List.of();
        }
        List<Long> sessionIds = sessions
            .stream()
            .map(WarehouseTransferSession::getId)
            .collect(Collectors.toList());
        Map<Long, List<String>> codes = requestCodesOf(sessionIds);
        Map<Long, Set<String>> palletReels = palletReelsOf(sessionIds);
        Map<Long, List<WarehouseTransferDetail>> details = detailRepository
            .findExported(id, sessionIds)
            .stream()
            .collect(
                Collectors.groupingBy(d ->
                    d.getWarehouseTransferSession().getId()
                )
            );

        return sessions
            .stream()
            .map(session -> {
                Long sessionId = session.getId();
                MaterialRequisitionSessionDTO dto =
                    new MaterialRequisitionSessionDTO();
                dto.setSessionId(sessionId);
                dto.setStatus(session.getStatus());
                dto.setCreatedAt(session.getCreatedAt());
                dto.setCreatedBy(session.getCreatedBy());
                dto.setRequestCodes(codes.getOrDefault(sessionId, List.of()));
                Set<String> onPallet = palletReels.getOrDefault(
                    sessionId,
                    Set.of()
                );
                dto.setLines(
                    details
                        .getOrDefault(sessionId, List.of())
                        .stream()
                        .map(d -> toLine(d, onPallet))
                        .collect(Collectors.toList())
                );
                return dto;
            })
            .collect(Collectors.toList());
    }

    private static MaterialRequisitionSessionDTO.Line toLine(
        WarehouseTransferDetail detail,
        Set<String> onPallet
    ) {
        MaterialRequisitionSessionDTO.Line line =
            new MaterialRequisitionSessionDTO.Line();
        line.setId(detail.getId());
        line.setReelId(detail.getReelId());
        line.setSapCode(detail.getSapCode());
        line.setQuantity(detail.getQuantityOverride());
        line.setPartNumber(detail.getPartNumber());
        line.setLot(detail.getLot());
        line.setManufacturingDate(detail.getManufacturingDate());
        line.setExpirationDate(detail.getExpirationDate());
        line.setMaterialRequisitionId(detail.getMaterialRequisitionId());
        line.setOnPallet(
            detail.getReelId() != null && onPallet.contains(detail.getReelId())
        );
        return line;
    }

    /** phien -> ma cac phieu: request_code, chua co thi SAP = doc_entry, nguon khac = id. */
    private Map<Long, List<String>> requestCodesOf(List<Long> sessionIds) {
        List<WhtsMr> links =
            whtsMrRepository.findByWarehouseTransferSessionIdInOrderByIdAsc(
                sessionIds
            );
        Map<Long, String> codeById = new HashMap<>();
        requisitionRepository
            .findAllById(
                links
                    .stream()
                    .map(WhtsMr::getMaterialRequisitionId)
                    .collect(Collectors.toSet())
            )
            .forEach(r -> codeById.put(r.getId(), requestCode(r)));
        Map<Long, List<String>> result = new HashMap<>();
        for (WhtsMr link : links) {
            String code = codeById.get(link.getMaterialRequisitionId());
            if (code != null) {
                result
                    .computeIfAbsent(link.getWarehouseTransferSessionId(), k ->
                        new ArrayList<>()
                    )
                    .add(code);
            }
        }
        return result;
    }

    private static String requestCode(MaterialRequisition r) {
        if (r.getRequestCode() != null && !r.getRequestCode().isBlank()) {
            return r.getRequestCode().trim();
        }
        return SOURCE_SAP.equalsIgnoreCase(r.getSource()) &&
            r.getDocEntry() != null
            ? r.getDocEntry().toString()
            : r.getId().toString();
    }

    /** phien -> ReelID nam tren cac pallet da scan trong phien. */
    private Map<Long, Set<String>> palletReelsOf(List<Long> sessionIds) {
        List<ScanPallet> pallets =
            scanPalletRepository.findByBusinessSourceIdIn(sessionIds);
        if (pallets.isEmpty()) {
            return Map.of();
        }
        Map<String, Set<String>> reelsBySerial = new HashMap<>();
        for (Object[] row : palletBoxMappingRepository.findReelIdsBySerialPalletIn(
            pallets
                .stream()
                .map(ScanPallet::getSerialPallet)
                .collect(Collectors.toSet())
        )) {
            reelsBySerial
                .computeIfAbsent((String) row[0], k -> new HashSet<>())
                .add((String) row[1]);
        }
        Map<Long, Set<String>> result = new HashMap<>();
        for (ScanPallet pallet : pallets) {
            result
                .computeIfAbsent(pallet.getBusinessSourceId(), k ->
                    new HashSet<>()
                )
                .addAll(
                    reelsBySerial.getOrDefault(
                        pallet.getSerialPallet(),
                        Set.of()
                    )
                );
        }
        return result;
    }

    private static String trim(Object value) {
        return value == null ? "" : value.toString().trim();
    }
}

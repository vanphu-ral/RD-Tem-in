package com.mycompany.myapp.service;

import com.mycompany.myapp.service.dto.PartWarehouseStockDTO;
import com.mycompany.myapp.service.dto.SapWarehouseStockDTO;
import com.mycompany.myapp.service.dto.StockByPartsRequestDTO;
import com.mycompany.myapp.service.dto.StockBySapsRequestDTO;
import com.mycompany.panacimmc.domain.PartAreaStockRaw;
import com.mycompany.panacimmc.domain.PartStockRaw;
import com.mycompany.panacimmc.domain.SapStockRaw;
import com.mycompany.panacimmc.domain.WarehouseAreaItemSummaryResponse;
import com.mycompany.panacimmc.repository.InventoryRepository;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Tồn kho WMS theo part number tại kho ERP (01, 02, 05...).
 * Kho ERP được quy đổi sang Area của PanaCIM theo bảng WAREHOUSE_AREAS
 * (đối chiếu "Danh sách kho ERP 10.2026" với bảng Area, 12/2026).
 */
@Service
public class WarehouseStockService {

    /**
     * Kho ERP → các Area_Name tương ứng, đối chiếu theo số trong mã area,
     * tên vị trí (06-A01-01...) và Area_Description (VD: RD-LED-14 "Kho chị Hoà 2",
     * LR-LED1 "Kho-Nganh-LED1"). Kho không có area (09, 10, 13, 15, 27, IQC) → tồn = 0.
     */
    static final Map<String, List<String>> WAREHOUSE_AREAS = Map.ofEntries(
        Map.entry("01", List.of("RD-Warehouse")),
        Map.entry("02", List.of("RD-LED-02")),
        Map.entry("03", List.of("RD-LED-03")),
        Map.entry("05", List.of("RD-LED-05")),
        Map.entry("06", List.of("RD-LED-06", "LR-LED1")),
        Map.entry("07", List.of("RD-LED-07", "LR-SMART")),
        Map.entry("08", List.of("RD-LED-08", "LR-LED2")),
        Map.entry("11", List.of("RD-LED-11", "CNPT-01")),
        Map.entry("12", List.of("RD-LED-12")),
        Map.entry("14", List.of("RD-LED-14")),
        Map.entry("17", List.of("RD-LED-17")),
        Map.entry("18", List.of("RD-TT-18")),
        Map.entry("19", List.of("RD-LED-19")),
        Map.entry("20", List.of("RD-LED-20"))
    );

    /** Mã kho giả cho tổng tồn mọi vị trí (khi includeTotal) */
    public static final String ALL_WAREHOUSES = "ALL";

    /** Giới hạn tham số IN của SQL Server (~2100) — chia lô cho an toàn. */
    private static final int PART_BATCH = 1000;

    private final InventoryRepository inventoryRepository;
    private final WarehouseSummaryDataCacheService summaryCache;

    public WarehouseStockService(
        InventoryRepository inventoryRepository,
        WarehouseSummaryDataCacheService summaryCache
    ) {
        this.inventoryRepository = inventoryRepository;
        this.summaryCache = summaryCache;
    }

    /**
     * Tồn theo mã SAP, tách theo part đang có trong kho. Chỉ trả các dòng có tồn — không có dòng = 0.
     * Tồn từng kho lấy thẳng từ PanaCIM; dòng tổng "ALL" (includeTotal) lấy từ bộ nhớ đệm của
     * Tổng hợp kho (tối đa 10 phút) vì quét mọi kho mất nhiều giây.
     */
    public List<SapWarehouseStockDTO> getStockBySaps(
        StockBySapsRequestDTO request
    ) {
        List<String> sapCodes = distinctTrimmed(request.getSapCodes());
        Map<String, String> areaToWarehouse = areaToWarehouse(
            distinctTrimmed(request.getWarehouseCodes())
        );

        // 1 kho có thể gồm nhiều area → cộng dồn theo (mã, kho, part)
        Map<List<String>, Double> totals = new LinkedHashMap<>();
        for (int i = 0; i < sapCodes.size(); i += PART_BATCH) {
            List<String> batch = sapCodes.subList(
                i,
                Math.min(i + PART_BATCH, sapCodes.size())
            );
            areaToWarehouse
                .keySet()
                .parallelStream()
                .flatMap(area ->
                    inventoryRepository
                        .getStockBySapCodesAndArea(batch, area)
                        .stream()
                )
                .filter(row -> areaToWarehouse.containsKey(row.getAreaCode()))
                .collect(Collectors.toList())
                .forEach(row ->
                    totals.merge(
                        List.of(
                            row.getSapCode(),
                            areaToWarehouse.get(row.getAreaCode()),
                            Objects.requireNonNullElse(
                                row.getPartNumber(),
                                ""
                            ).trim()
                        ),
                        Objects.requireNonNullElse(row.getQuantity(), 0d),
                        Double::sum
                    )
                );
        }
        if (request.isIncludeTotal() && !sapCodes.isEmpty()) {
            Set<String> wanted = new HashSet<>(sapCodes);
            for (WarehouseAreaItemSummaryResponse row : summaryCache
                .getOrLoadFullSnapshot()
                .getRawRows()) {
                if (
                    row.getItemCode() != null &&
                    wanted.contains(row.getItemCode()) &&
                    row.getQuantity() != null
                ) {
                    totals.merge(
                        List.of(
                            row.getItemCode(),
                            ALL_WAREHOUSES,
                            Objects.requireNonNullElse(
                                row.getPartNumber(),
                                ""
                            ).trim()
                        ),
                        row.getQuantity().doubleValue(),
                        Double::sum
                    );
                }
            }
        }
        List<SapWarehouseStockDTO> result = new ArrayList<>();
        totals.forEach((key, quantity) ->
            result.add(
                new SapWarehouseStockDTO(
                    key.get(0),
                    key.get(1),
                    key.get(2),
                    quantity
                )
            )
        );
        return result;
    }

    /**
     * Trả đủ mọi cặp (part, kho) được hỏi — không có tồn thì quantity = 0.
     * includeTotal → thêm 1 dòng/part với warehouseCode = "ALL" (tổng mọi vị trí).
     */
    public List<PartWarehouseStockDTO> getStockByParts(
        StockByPartsRequestDTO request
    ) {
        List<String> parts = distinctTrimmed(request.getPartNumbers());
        List<String> warehouses = distinctTrimmed(request.getWarehouseCodes());
        if (
            parts.isEmpty() ||
            (warehouses.isEmpty() && !request.isIncludeTotal())
        ) {
            return List.of();
        }

        Map<String, String> areaToWarehouse = areaToWarehouse(warehouses);

        // key: part|kho → tổng tồn
        Map<String, Double> totals = new LinkedHashMap<>();
        if (!areaToWarehouse.isEmpty()) {
            List<String> areas = new ArrayList<>(areaToWarehouse.keySet());
            for (int i = 0; i < parts.size(); i += PART_BATCH) {
                List<String> batch = parts.subList(
                    i,
                    Math.min(i + PART_BATCH, parts.size())
                );
                for (PartAreaStockRaw row : inventoryRepository.getStockByPartsAndAreas(
                    batch,
                    areas
                )) {
                    String wh = areaToWarehouse.get(row.getAreaCode());
                    if (wh == null || row.getPartNumber() == null) {
                        continue;
                    }
                    totals.merge(
                        row.getPartNumber().trim() + "|" + wh,
                        Objects.requireNonNullElse(row.getQuantity(), 0d),
                        Double::sum
                    );
                }
            }
        }

        if (request.isIncludeTotal()) {
            for (int i = 0; i < parts.size(); i += PART_BATCH) {
                for (PartStockRaw row : inventoryRepository.getTotalStockByParts(
                    parts.subList(i, Math.min(i + PART_BATCH, parts.size()))
                )) {
                    if (row.getPartNumber() != null) {
                        totals.merge(
                            row.getPartNumber().trim() + "|" + ALL_WAREHOUSES,
                            Objects.requireNonNullElse(row.getQuantity(), 0d),
                            Double::sum
                        );
                    }
                }
            }
        }

        List<PartWarehouseStockDTO> result = new ArrayList<>();
        for (String part : parts) {
            if (request.isIncludeTotal()) {
                result.add(
                    new PartWarehouseStockDTO(
                        part,
                        ALL_WAREHOUSES,
                        totals.getOrDefault(part + "|" + ALL_WAREHOUSES, 0d)
                    )
                );
            }
            for (String wh : warehouses) {
                result.add(
                    new PartWarehouseStockDTO(
                        part,
                        wh,
                        totals.getOrDefault(part + "|" + wh, 0d)
                    )
                );
            }
        }
        return result;
    }

    private static Map<String, String> areaToWarehouse(
        List<String> warehouses
    ) {
        Map<String, String> out = new LinkedHashMap<>();
        for (String wh : warehouses) {
            for (String area : WAREHOUSE_AREAS.getOrDefault(wh, List.of())) {
                out.put(area, wh);
            }
        }
        return out;
    }

    private static List<String> distinctTrimmed(List<String> values) {
        Set<String> out = new LinkedHashSet<>();
        if (values != null) {
            for (String v : values) {
                if (v != null && !v.trim().isEmpty()) {
                    out.add(v.trim());
                }
            }
        }
        return new ArrayList<>(out);
    }
}

package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.repository.partner8.ProductionOrderCheckRepository;
import com.mycompany.myapp.repository.partner8.ProductionOrderCheckRepository.OrderFilter;
import com.mycompany.myapp.service.ProductionOrderCheckService;
import com.mycompany.myapp.service.dto.ProductionOrderInfoDTO;
import com.mycompany.myapp.service.dto.ProductionOrderScanHistoryDTO;
import com.mycompany.myapp.service.dto.ProductionOrderUpdateHistoryDTO;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Kiểm tra Barcode — đối chiếu lệnh sản xuất (DB ScadaMappingInfo).
 * Lệnh do SCADA ghi thẳng vào ProductionOrderInfo khi start; ở đây chỉ đọc lệnh,
 * ghi lịch sử scan và sửa giá trị kiểm tra (kèm log).
 */
@RestController
@RequestMapping("/api/production-order-check")
public class ProductionOrderCheckResource {

    private static final String TOTAL_COUNT = "X-Total-Count";

    private final ProductionOrderCheckRepository repository;
    private final ProductionOrderCheckService service;

    public ProductionOrderCheckResource(
        ProductionOrderCheckRepository repository,
        ProductionOrderCheckService service
    ) {
        this.repository = repository;
        this.service = service;
    }

    /** Danh sách lệnh (mới nhất trước), tổng số bản ghi trong header X-Total-Count. */
    @GetMapping("/orders")
    public ResponseEntity<List<ProductionOrderInfoDTO>> getOrders(
        @RequestParam(required = false) String workOrder,
        @RequestParam(required = false) String lotNumber,
        @RequestParam(required = false) String productCode,
        @RequestParam(required = false) String lineName,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) @DateTimeFormat(
            iso = DateTimeFormat.ISO.DATE
        ) LocalDate fromDate,
        @RequestParam(required = false) @DateTimeFormat(
            iso = DateTimeFormat.ISO.DATE
        ) LocalDate toDate,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        OrderFilter f = new OrderFilter();
        f.workOrder = workOrder;
        f.lotNumber = lotNumber;
        f.productCode = productCode;
        f.lineName = lineName;
        f.status = status;
        f.fromDate = fromDate;
        f.toDate = toDate;
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 500);
        return ResponseEntity.ok()
            .header(TOTAL_COUNT, String.valueOf(repository.countOrders(f)))
            .body(repository.findOrders(f, p, s));
    }

    @GetMapping("/orders/{id}")
    public ResponseEntity<ProductionOrderInfoDTO> getOrder(
        @PathVariable Integer id
    ) {
        return ResponseEntity.ok(service.getOrder(id));
    }

    /** Ghi 1 lần scan. Body: { "stageName": "...", "valueScan": "..." } → result OK/NG. */
    @PostMapping("/orders/{id}/scans")
    public ResponseEntity<ProductionOrderScanHistoryDTO> scan(
        @PathVariable Integer id,
        @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(
            service.scan(id, body.get("stageName"), body.get("valueScan"))
        );
    }

    /** Lịch sử scan của lệnh, lọc theo công đoạn / kết quả. */
    @GetMapping("/orders/{id}/scans")
    public ResponseEntity<List<ProductionOrderScanHistoryDTO>> getScans(
        @PathVariable Integer id,
        @RequestParam(required = false) String stageName,
        @RequestParam(required = false) String result,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "50") int size
    ) {
        String workOrder = service.getOrder(id).getWorkOrder();
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 1000);
        return ResponseEntity.ok()
            .header(
                TOTAL_COUNT,
                String.valueOf(
                    repository.countScans(workOrder, stageName, result)
                )
            )
            .body(repository.findScans(workOrder, stageName, result, p, s));
    }

    /** Thống kê scan theo công đoạn: stageName, total, okCount, ngCount. */
    @GetMapping("/orders/{id}/scan-summary")
    public ResponseEntity<List<Map<String, Object>>> getScanSummary(
        @PathVariable Integer id
    ) {
        String workOrder = service.getOrder(id).getWorkOrder();
        return ResponseEntity.ok(repository.summarizeScans(workOrder));
    }

    /** Sửa giá trị kiểm tra. Body: { "valueCheck": "..." }. Ghi log vào UpdateHistory. */
    @PutMapping("/orders/{id}/value-check")
    public ResponseEntity<ProductionOrderInfoDTO> updateValueCheck(
        @PathVariable Integer id,
        @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(
            service.updateValueCheck(id, body.get("valueCheck"))
        );
    }

    /** Lịch sử chỉnh sửa giá trị kiểm tra của lệnh (mới nhất trước). */
    @GetMapping("/orders/{id}/update-history")
    public ResponseEntity<
        List<ProductionOrderUpdateHistoryDTO>
    > getUpdateHistory(@PathVariable Integer id) {
        service.getOrder(id);
        return ResponseEntity.ok(repository.findUpdateHistory(id));
    }
}

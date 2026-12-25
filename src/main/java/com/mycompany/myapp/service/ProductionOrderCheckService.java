package com.mycompany.myapp.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.repository.partner8.ProductionOrderCheckRepository;
import com.mycompany.myapp.security.SecurityUtils;
import com.mycompany.myapp.service.dto.ProductionOrderInfoDTO;
import com.mycompany.myapp.service.dto.ProductionOrderScanHistoryDTO;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Nghiệp vụ Kiểm tra Barcode (đối chiếu lệnh sản xuất) trên DB ScadaMappingInfo. */
@Service
public class ProductionOrderCheckService {

    public static final String RESULT_OK = "OK";
    public static final String RESULT_NG = "NG";

    private final ProductionOrderCheckRepository repository;
    private final ObjectMapper objectMapper;

    public ProductionOrderCheckService(
        ProductionOrderCheckRepository repository,
        ObjectMapper objectMapper
    ) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public ProductionOrderInfoDTO getOrder(Integer id) {
        return repository
            .findOrderById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy lệnh id=" + id
                )
            );
    }

    /**
     * Ghi 1 lần scan: so value_scan với value_check của lệnh (cắt khoảng trắng 2 đầu),
     * lưu ProductionOrderScanHistory và trả về bản ghi vừa lưu (result OK/NG).
     */
    public ProductionOrderScanHistoryDTO scan(
        Integer orderId,
        String stageName,
        String valueScan
    ) {
        if (stageName == null || stageName.trim().isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Chưa chọn công đoạn (stageName)"
            );
        }
        if (valueScan == null || valueScan.trim().isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Giá trị scan (valueScan) trống"
            );
        }
        ProductionOrderInfoDTO order = getOrder(orderId);
        String valueCheck = order.getValueCheck();
        String result = valueCheck != null &&
            valueCheck.trim().equals(valueScan.trim())
            ? RESULT_OK
            : RESULT_NG;
        return repository.insertScan(
            order.getWorkOrder(),
            valueCheck,
            valueScan.trim(),
            result,
            stageName.trim()
        );
    }

    /**
     * Sửa value_check của lệnh và ghi ProductionOrderUpdateHistory (detail JSON gồm
     * thông tin lệnh + giá trị cũ/mới) trong cùng 1 transaction.
     */
    @Transactional("partner8TransactionManager")
    public ProductionOrderInfoDTO updateValueCheck(
        Integer orderId,
        String newValueCheck
    ) {
        if (newValueCheck == null || newValueCheck.trim().isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Giá trị kiểm tra (valueCheck) trống"
            );
        }
        ProductionOrderInfoDTO order = getOrder(orderId);
        String oldValue = order.getValueCheck();
        String newValue = newValueCheck.trim();

        repository.updateValueCheck(orderId, newValue);

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", order.getId());
        detail.put("workOrder", order.getWorkOrder());
        detail.put("lotNumber", order.getLotNumber());
        detail.put("productCode", order.getProductCode());
        detail.put("productName", order.getProductName());
        detail.put("lineName", order.getLineName());
        detail.put("field", "value_check");
        detail.put("oldValue", oldValue);
        detail.put("newValue", newValue);
        repository.insertUpdateHistory(
            orderId,
            SecurityUtils.getCurrentUserLogin().orElse(null),
            toJson(detail)
        );
        return getOrder(orderId);
    }

    private String toJson(Object o) {
        try {
            return objectMapper.writeValueAsString(o);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}

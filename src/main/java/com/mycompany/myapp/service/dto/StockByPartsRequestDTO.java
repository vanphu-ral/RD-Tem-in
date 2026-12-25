package com.mycompany.myapp.service.dto;

import java.util.ArrayList;
import java.util.List;

/** Hỏi tồn nhiều part number tại nhiều kho ERP (01, 05, 06...) trong 1 lần gọi. */
public class StockByPartsRequestDTO {

    private List<String> partNumbers = new ArrayList<>();
    private List<String> warehouseCodes = new ArrayList<>();
    /** true → trả thêm tổng tồn mọi vị trí, warehouseCode = "ALL" */
    private boolean includeTotal;

    public List<String> getPartNumbers() {
        return partNumbers;
    }

    public void setPartNumbers(List<String> partNumbers) {
        this.partNumbers = partNumbers;
    }

    public List<String> getWarehouseCodes() {
        return warehouseCodes;
    }

    public void setWarehouseCodes(List<String> warehouseCodes) {
        this.warehouseCodes = warehouseCodes;
    }

    public boolean isIncludeTotal() {
        return includeTotal;
    }

    public void setIncludeTotal(boolean includeTotal) {
        this.includeTotal = includeTotal;
    }
}

package com.mycompany.myapp.service.dto;

import java.util.ArrayList;
import java.util.List;

/** Hỏi tồn nhiều mã SAP tại nhiều kho ERP (01, 05, 06...) trong 1 lần gọi. */
public class StockBySapsRequestDTO {

    private List<String> sapCodes = new ArrayList<>();
    private List<String> warehouseCodes = new ArrayList<>();
    /** true → trả thêm tổng tồn mọi vị trí, warehouseCode = "ALL" */
    private boolean includeTotal;

    public List<String> getSapCodes() {
        return sapCodes;
    }

    public void setSapCodes(List<String> sapCodes) {
        this.sapCodes = sapCodes;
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

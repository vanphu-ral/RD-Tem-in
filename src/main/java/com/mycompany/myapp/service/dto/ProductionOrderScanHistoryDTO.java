package com.mycompany.myapp.service.dto;

import java.time.LocalDateTime;

/** Bản ghi ScadaMappingInfo.dbo.ProductionOrderScanHistory. */
public class ProductionOrderScanHistoryDTO {

    private Integer id;
    private String workOrder;
    private String valueCheck;
    private String valueScan;
    private String result;
    private String stageName;
    private LocalDateTime timeScan;

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getWorkOrder() {
        return workOrder;
    }

    public void setWorkOrder(String workOrder) {
        this.workOrder = workOrder;
    }

    public String getValueCheck() {
        return valueCheck;
    }

    public void setValueCheck(String valueCheck) {
        this.valueCheck = valueCheck;
    }

    public String getValueScan() {
        return valueScan;
    }

    public void setValueScan(String valueScan) {
        this.valueScan = valueScan;
    }

    public String getResult() {
        return result;
    }

    public void setResult(String result) {
        this.result = result;
    }

    public String getStageName() {
        return stageName;
    }

    public void setStageName(String stageName) {
        this.stageName = stageName;
    }

    public LocalDateTime getTimeScan() {
        return timeScan;
    }

    public void setTimeScan(LocalDateTime timeScan) {
        this.timeScan = timeScan;
    }
}

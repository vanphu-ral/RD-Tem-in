package com.mycompany.myapp.service.dto;

import java.time.LocalDateTime;

/** Bản ghi ScadaMappingInfo.dbo.ProductionOrderInfo (lệnh do SCADA ghi khi start). */
public class ProductionOrderInfoDTO {

    private Integer id;
    private String workOrder;
    private String lotNumber;
    private Integer numberOfPlan;
    private String productCode;
    private String productName;
    private String valueCheck;
    private String lineName;
    private String status;
    private LocalDateTime runTime;
    private LocalDateTime startTime;
    private LocalDateTime createdTime;
    private LocalDateTime updatedTime;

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

    public String getLotNumber() {
        return lotNumber;
    }

    public void setLotNumber(String lotNumber) {
        this.lotNumber = lotNumber;
    }

    public Integer getNumberOfPlan() {
        return numberOfPlan;
    }

    public void setNumberOfPlan(Integer numberOfPlan) {
        this.numberOfPlan = numberOfPlan;
    }

    public String getProductCode() {
        return productCode;
    }

    public void setProductCode(String productCode) {
        this.productCode = productCode;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getValueCheck() {
        return valueCheck;
    }

    public void setValueCheck(String valueCheck) {
        this.valueCheck = valueCheck;
    }

    public String getLineName() {
        return lineName;
    }

    public void setLineName(String lineName) {
        this.lineName = lineName;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getRunTime() {
        return runTime;
    }

    public void setRunTime(LocalDateTime runTime) {
        this.runTime = runTime;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalDateTime startTime) {
        this.startTime = startTime;
    }

    public LocalDateTime getCreatedTime() {
        return createdTime;
    }

    public void setCreatedTime(LocalDateTime createdTime) {
        this.createdTime = createdTime;
    }

    public LocalDateTime getUpdatedTime() {
        return updatedTime;
    }

    public void setUpdatedTime(LocalDateTime updatedTime) {
        this.updatedTime = updatedTime;
    }
}

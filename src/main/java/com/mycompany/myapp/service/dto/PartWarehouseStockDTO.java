package com.mycompany.myapp.service.dto;

/** Tồn của 1 part number tại 1 kho ERP. */
public class PartWarehouseStockDTO {

    private String partNumber;
    private String warehouseCode;
    private double quantity;

    public PartWarehouseStockDTO() {}

    public PartWarehouseStockDTO(
        String partNumber,
        String warehouseCode,
        double quantity
    ) {
        this.partNumber = partNumber;
        this.warehouseCode = warehouseCode;
        this.quantity = quantity;
    }

    public String getPartNumber() {
        return partNumber;
    }

    public void setPartNumber(String partNumber) {
        this.partNumber = partNumber;
    }

    public String getWarehouseCode() {
        return warehouseCode;
    }

    public void setWarehouseCode(String warehouseCode) {
        this.warehouseCode = warehouseCode;
    }

    public double getQuantity() {
        return quantity;
    }

    public void setQuantity(double quantity) {
        this.quantity = quantity;
    }
}

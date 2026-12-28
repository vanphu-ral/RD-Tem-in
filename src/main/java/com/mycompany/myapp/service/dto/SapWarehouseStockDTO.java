package com.mycompany.myapp.service.dto;

/** Tồn của 1 mã SAP tại 1 kho ERP, tách theo part number đang có trong kho. */
public class SapWarehouseStockDTO {

    private final String sapCode;
    private final String warehouseCode;
    /** Rỗng: thùng không khai part, hoặc dòng tổng "ALL" (không tách part) */
    private final String partNumber;
    private final double quantity;

    public SapWarehouseStockDTO(
        String sapCode,
        String warehouseCode,
        String partNumber,
        double quantity
    ) {
        this.sapCode = sapCode;
        this.warehouseCode = warehouseCode;
        this.partNumber = partNumber;
        this.quantity = quantity;
    }

    public String getSapCode() {
        return sapCode;
    }

    public String getWarehouseCode() {
        return warehouseCode;
    }

    public String getPartNumber() {
        return partNumber;
    }

    public double getQuantity() {
        return quantity;
    }
}

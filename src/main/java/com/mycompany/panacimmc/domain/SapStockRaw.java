package com.mycompany.panacimmc.domain;

/** Tồn theo mã SAP + part number + area (tổng hợp từ Inventory). */
public interface SapStockRaw {
    String getSapCode();
    String getPartNumber();
    String getAreaCode();
    Double getQuantity();
}

package com.mycompany.panacimmc.domain;

/** Tồn theo part number + area (tổng hợp từ Inventory). */
public interface PartAreaStockRaw {
    String getPartNumber();
    String getAreaCode();
    Double getQuantity();
}

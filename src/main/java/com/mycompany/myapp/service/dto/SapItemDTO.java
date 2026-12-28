package com.mycompany.myapp.service.dto;

/** Mã + tên vật tư SAP (kết quả tìm theo tên). */
public class SapItemDTO {

    private final String itemCode;
    private final String itemName;

    public SapItemDTO(String itemCode, String itemName) {
        this.itemCode = itemCode;
        this.itemName = itemName;
    }

    public String getItemCode() {
        return itemCode;
    }

    public String getItemName() {
        return itemName;
    }
}

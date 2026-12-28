package com.mycompany.panacimmc.domain;

public interface WarehouseAreaItemSummaryResponse {
    String getAreaCode();
    String getAreaName();
    String getItemCode();
    String getPartNumber();
    Integer getQuantity();
    Integer getMaterialIdentifierCount();
}

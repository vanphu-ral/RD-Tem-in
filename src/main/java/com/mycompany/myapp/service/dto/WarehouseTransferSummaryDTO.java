package com.mycompany.myapp.service.dto;

import java.io.Serializable;
import java.util.Objects;

public class WarehouseTransferSummaryDTO implements Serializable {

    /** Ma phieu de nghi linh (material_requisition.request_code). */
    private String requestCode;
    /** Nguon cua phieu (material_requisition.source). */
    private String source;
    private long numberOfRecord;
    private long totalQuantity;

    public WarehouseTransferSummaryDTO() {}

    public WarehouseTransferSummaryDTO(
        String requestCode,
        String source,
        long numberOfRecord,
        long totalQuantity
    ) {
        this.requestCode = requestCode;
        this.source = source;
        this.numberOfRecord = numberOfRecord;
        this.totalQuantity = totalQuantity;
    }

    public String getRequestCode() {
        return requestCode;
    }

    public void setRequestCode(String requestCode) {
        this.requestCode = requestCode;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public long getNumberOfRecord() {
        return numberOfRecord;
    }

    public void setNumberOfRecord(long numberOfRecord) {
        this.numberOfRecord = numberOfRecord;
    }

    public long getTotalQuantity() {
        return totalQuantity;
    }

    public void setTotalQuantity(long totalQuantity) {
        this.totalQuantity = totalQuantity;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        WarehouseTransferSummaryDTO that = (WarehouseTransferSummaryDTO) o;
        return (
            numberOfRecord == that.numberOfRecord &&
            totalQuantity == that.totalQuantity &&
            Objects.equals(requestCode, that.requestCode) &&
            Objects.equals(source, that.source)
        );
    }

    @Override
    public int hashCode() {
        return Objects.hash(requestCode, source, numberOfRecord, totalQuantity);
    }

    @Override
    public String toString() {
        return (
            "WarehouseTransferSummaryDTO{" +
            "requestCode='" +
            requestCode +
            "', source='" +
            source +
            "'" +
            ", numberOfRecord=" +
            numberOfRecord +
            ", totalQuantity=" +
            totalQuantity +
            '}'
        );
    }
}

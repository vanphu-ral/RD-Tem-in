package com.mycompany.myapp.service.dto;

import java.io.Serializable;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Mot phien xuat cua phieu de nghi linh, chi gom cac dong da xuat cua phieu do. */
public class MaterialRequisitionSessionDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long sessionId;
    private String status;
    private Instant createdAt;
    private String createdBy;
    /** Ma cac phieu xuat chung trong phien (gom ca phieu dang xem). */
    private List<String> requestCodes = new ArrayList<>();
    private List<Line> lines = new ArrayList<>();

    public Long getSessionId() {
        return sessionId;
    }

    public void setSessionId(Long sessionId) {
        this.sessionId = sessionId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public List<String> getRequestCodes() {
        return requestCodes;
    }

    public void setRequestCodes(List<String> requestCodes) {
        this.requestCodes = requestCodes;
    }

    public List<Line> getLines() {
        return lines;
    }

    public void setLines(List<Line> lines) {
        this.lines = lines;
    }

    /** Mot thung da scan, hoac mot lan khai bao SL (reelId trong). */
    public static class Line implements Serializable {

        private static final long serialVersionUID = 1L;

        /** warehouse_transfer_detail.id. */
        private Long id;
        private String reelId;
        private String sapCode;
        private Integer quantity;
        private String partNumber;
        private String lot;
        private String manufacturingDate;
        private String expirationDate;
        /** null = du lieu cu chua gan phieu. */
        private Long materialRequisitionId;
        /** Thung nam tren pallet da scan trong phien. */
        private boolean onPallet;

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getReelId() {
            return reelId;
        }

        public void setReelId(String reelId) {
            this.reelId = reelId;
        }

        public String getSapCode() {
            return sapCode;
        }

        public void setSapCode(String sapCode) {
            this.sapCode = sapCode;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }

        public String getPartNumber() {
            return partNumber;
        }

        public void setPartNumber(String partNumber) {
            this.partNumber = partNumber;
        }

        public String getLot() {
            return lot;
        }

        public void setLot(String lot) {
            this.lot = lot;
        }

        public String getManufacturingDate() {
            return manufacturingDate;
        }

        public void setManufacturingDate(String manufacturingDate) {
            this.manufacturingDate = manufacturingDate;
        }

        public String getExpirationDate() {
            return expirationDate;
        }

        public void setExpirationDate(String expirationDate) {
            this.expirationDate = expirationDate;
        }

        public Long getMaterialRequisitionId() {
            return materialRequisitionId;
        }

        public void setMaterialRequisitionId(Long materialRequisitionId) {
            this.materialRequisitionId = materialRequisitionId;
        }

        public boolean isOnPallet() {
            return onPallet;
        }

        public void setOnPallet(boolean onPallet) {
            this.onPallet = onPallet;
        }
    }
}

package com.mycompany.renderQr.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.io.Serializable;

/**
 * DTO representing a single label to be rendered on a QR label template.
 * Field names match the incoming JSON request body exactly.
 */
public class RenderQrLabelDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    @JsonProperty("id")
    private String id;

    @JsonProperty("productOfRequestId")
    private String productOfRequestId;

    @JsonProperty("ReelID")
    private String reelID;

    @JsonProperty("sapCode")
    private String sapCode;

    @JsonProperty("productName")
    private String productName;

    @JsonProperty("partNumber")
    private String partNumber;

    @JsonProperty("lot")
    private String lot;

    @JsonProperty("initialQuantity")
    private Integer initialQuantity;

    @JsonProperty("vendor")
    private String vendor;

    @JsonProperty("userData1")
    private String userData1;

    @JsonProperty("userData2")
    private String userData2;

    @JsonProperty("userData3")
    private String userData3;

    @JsonProperty("userData4")
    private String userData4;

    @JsonProperty("userData5")
    private String userData5;

    @JsonProperty("storageUnit")
    private String storageUnit;

    @JsonProperty("expirationDate")
    private String expirationDate;

    @JsonProperty("manufacturingDate")
    private String manufacturingDate;

    @JsonProperty("arrivalDate")
    private String arrivalDate;

    @JsonProperty("QRCode")
    private String qrCode;

    @JsonProperty("weight")
    private Double weight;

    @JsonProperty("dimensions")
    private String dimensions;

    @JsonProperty("color")
    private String color;

    @JsonProperty("operator")
    private String operator;

    @JsonProperty("invoiceNo")
    private String invoiceNo;

    @JsonProperty("unit")
    private String unit;

    @JsonProperty("unitOfsize")
    private String unitOfsize;

    @JsonProperty("unitOfWeight")
    private String unitOfWeight;

    @JsonProperty("boxNo")
    private String boxNo;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProductOfRequestId() {
        return productOfRequestId;
    }

    public void setProductOfRequestId(String productOfRequestId) {
        this.productOfRequestId = productOfRequestId;
    }

    public String getReelID() {
        return reelID;
    }

    public void setReelID(String reelID) {
        this.reelID = reelID;
    }

    public String getSapCode() {
        return sapCode;
    }

    public void setSapCode(String sapCode) {
        this.sapCode = sapCode;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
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

    public Integer getInitialQuantity() {
        return initialQuantity;
    }

    public void setInitialQuantity(Integer initialQuantity) {
        this.initialQuantity = initialQuantity;
    }

    public String getVendor() {
        return vendor;
    }

    public void setVendor(String vendor) {
        this.vendor = vendor;
    }

    public String getUserData1() {
        return userData1;
    }

    public void setUserData1(String userData1) {
        this.userData1 = userData1;
    }

    public String getUserData2() {
        return userData2;
    }

    public void setUserData2(String userData2) {
        this.userData2 = userData2;
    }

    public String getUserData3() {
        return userData3;
    }

    public void setUserData3(String userData3) {
        this.userData3 = userData3;
    }

    public String getUserData4() {
        return userData4;
    }

    public void setUserData4(String userData4) {
        this.userData4 = userData4;
    }

    public String getUserData5() {
        return userData5;
    }

    public void setUserData5(String userData5) {
        this.userData5 = userData5;
    }

    public String getStorageUnit() {
        return storageUnit;
    }

    public void setStorageUnit(String storageUnit) {
        this.storageUnit = storageUnit;
    }

    public String getExpirationDate() {
        return expirationDate;
    }

    public void setExpirationDate(String expirationDate) {
        this.expirationDate = expirationDate;
    }

    public String getManufacturingDate() {
        return manufacturingDate;
    }

    public void setManufacturingDate(String manufacturingDate) {
        this.manufacturingDate = manufacturingDate;
    }

    public String getArrivalDate() {
        return arrivalDate;
    }

    public void setArrivalDate(String arrivalDate) {
        this.arrivalDate = arrivalDate;
    }

    public String getQrCode() {
        return qrCode;
    }

    public void setQrCode(String qrCode) {
        this.qrCode = qrCode;
    }

    public Double getWeight() {
        return weight;
    }

    public void setWeight(Double weight) {
        this.weight = weight;
    }

    public String getDimensions() {
        return dimensions;
    }

    public void setDimensions(String dimensions) {
        this.dimensions = dimensions;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public String getOperator() {
        return operator;
    }

    public void setOperator(String operator) {
        this.operator = operator;
    }

    public String getInvoiceNo() {
        return invoiceNo;
    }

    public void setInvoiceNo(String invoiceNo) {
        this.invoiceNo = invoiceNo;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public String getUnitOfsize() {
        return unitOfsize;
    }

    public void setUnitOfsize(String unitOfsize) {
        this.unitOfsize = unitOfsize;
    }

    public String getUnitOfWeight() {
        return unitOfWeight;
    }

    public void setUnitOfWeight(String unitOfWeight) {
        this.unitOfWeight = unitOfWeight;
    }

    public String getBoxNo() {
        return boxNo;
    }

    public void setBoxNo(String boxNo) {
        this.boxNo = boxNo;
    }
}

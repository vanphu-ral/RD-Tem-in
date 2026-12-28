package com.mycompany.myapp.service.dto;

import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import com.mycompany.myapp.domain.enumeration.ApprovalScenarioStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

/**
 * Kich ban nguoi duyet kem toan bo kho va buoc ky, dung cho POST/PUT /api/approval-scenarios/.../full.
 * Cac truong chi doc (id, areaCode, areaName, approvalGroupName, stepOrder, created/updated) server tu dien khi tra ve.
 */
@Schema(
    description = "Kich ban nguoi duyet kem kho va buoc ky (luu ca cay trong mot transaction)"
)
public class ApprovalScenarioFullDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;

    @NotBlank
    @Size(max = 255)
    private String name;

    /** Bo trong khi tao moi thi mac dinh ACTIVE, khi cap nhat thi giu nguyen. */
    private ApprovalScenarioStatus status;

    private Instant createdAt;

    private String createdBy;

    private Instant updatedAt;

    private String updatedBy;

    @Valid
    private List<Area> areas = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public ApprovalScenarioStatus getStatus() {
        return status;
    }

    public void setStatus(ApprovalScenarioStatus status) {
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

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public List<Area> getAreas() {
        return areas;
    }

    public void setAreas(List<Area> areas) {
        this.areas = areas;
    }

    /** Mot kho ap dung kich ban. */
    public static class Area implements Serializable {

        private static final long serialVersionUID = 1L;

        private Long id;

        @NotNull
        private Long areaId;

        private String areaCode;

        private String areaName;

        @NotNull
        private ApprovalApplyAs applyAs;

        /** Thu tu trong mang chinh la thu tu ky (stepOrder = vi tri + 1). */
        @Valid
        private List<Step> steps = new ArrayList<>();

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public Long getAreaId() {
            return areaId;
        }

        public void setAreaId(Long areaId) {
            this.areaId = areaId;
        }

        public String getAreaCode() {
            return areaCode;
        }

        public void setAreaCode(String areaCode) {
            this.areaCode = areaCode;
        }

        public String getAreaName() {
            return areaName;
        }

        public void setAreaName(String areaName) {
            this.areaName = areaName;
        }

        public ApprovalApplyAs getApplyAs() {
            return applyAs;
        }

        public void setApplyAs(ApprovalApplyAs applyAs) {
            this.applyAs = applyAs;
        }

        public List<Step> getSteps() {
            return steps;
        }

        public void setSteps(List<Step> steps) {
            this.steps = steps;
        }
    }

    /** Mot o ky cua kho. */
    public static class Step implements Serializable {

        private static final long serialVersionUID = 1L;

        private Long id;

        private Integer stepOrder;

        @NotNull
        private Long approvalGroupId;

        private String approvalGroupName;

        private String printTitle;

        /** Bo trong = ca nhom duyet duoc (tu theo danh sach thanh vien cua nhom). */
        @Size(max = 50)
        private String approverUserId;

        /** Bo trong thi server lay ten tu thanh vien cua nhom. */
        @Size(max = 255)
        private String approverUserName;

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public Integer getStepOrder() {
            return stepOrder;
        }

        public void setStepOrder(Integer stepOrder) {
            this.stepOrder = stepOrder;
        }

        public Long getApprovalGroupId() {
            return approvalGroupId;
        }

        public void setApprovalGroupId(Long approvalGroupId) {
            this.approvalGroupId = approvalGroupId;
        }

        public String getApprovalGroupName() {
            return approvalGroupName;
        }

        public void setApprovalGroupName(String approvalGroupName) {
            this.approvalGroupName = approvalGroupName;
        }

        public String getPrintTitle() {
            return printTitle;
        }

        public void setPrintTitle(String printTitle) {
            this.printTitle = printTitle;
        }

        public String getApproverUserId() {
            return approverUserId;
        }

        public void setApproverUserId(String approverUserId) {
            this.approverUserId = approverUserId;
        }

        public String getApproverUserName() {
            return approverUserName;
        }

        public void setApproverUserName(String approverUserName) {
            this.approverUserName = approverUserName;
        }
    }
}

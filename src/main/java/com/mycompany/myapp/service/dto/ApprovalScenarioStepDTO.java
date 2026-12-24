package com.mycompany.myapp.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link com.mycompany.myapp.domain.ApprovalScenarioStep} entity.
 */
@Schema(description = "Nhom ky cua tung kho, theo thu tu")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalScenarioStepDTO implements Serializable {

    private Long id;

    @NotNull
    @Min(value = 1)
    private Integer stepOrder;

    @NotNull
    @Size(max = 50)
    private String approverUserId;

    @Size(max = 255)
    private String approverUserName;

    @NotNull
    private ApprovalGroupDTO approvalGroup;

    @NotNull
    private ApprovalScenarioAreaDTO approvalScenarioArea;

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

    public ApprovalGroupDTO getApprovalGroup() {
        return approvalGroup;
    }

    public void setApprovalGroup(ApprovalGroupDTO approvalGroup) {
        this.approvalGroup = approvalGroup;
    }

    public ApprovalScenarioAreaDTO getApprovalScenarioArea() {
        return approvalScenarioArea;
    }

    public void setApprovalScenarioArea(
        ApprovalScenarioAreaDTO approvalScenarioArea
    ) {
        this.approvalScenarioArea = approvalScenarioArea;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalScenarioStepDTO)) {
            return false;
        }

        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            (ApprovalScenarioStepDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, approvalScenarioStepDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "ApprovalScenarioStepDTO{" +
            "id=" + getId() +
            ", stepOrder=" + getStepOrder() +
            ", approvalGroup=" + getApprovalGroup() +
            ", approvalScenarioArea=" + getApprovalScenarioArea() +
            "}";
    }
}

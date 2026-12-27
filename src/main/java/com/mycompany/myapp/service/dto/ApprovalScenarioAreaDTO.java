package com.mycompany.myapp.service.dto;

import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link com.mycompany.myapp.domain.ApprovalScenarioArea} entity.
 */
@Schema(
    description = "Kho ap dung kich ban. Mot kho co the thuoc nhieu kich ban; trong mot kich ban khong trung (areaId, applyAs)"
)
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalScenarioAreaDTO implements Serializable {

    private Long id;

    @NotNull
    private Long areaId;

    @NotNull
    private ApprovalApplyAs applyAs;

    @NotNull
    private ApprovalScenarioDTO approvalScenario;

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

    public ApprovalApplyAs getApplyAs() {
        return applyAs;
    }

    public void setApplyAs(ApprovalApplyAs applyAs) {
        this.applyAs = applyAs;
    }

    public ApprovalScenarioDTO getApprovalScenario() {
        return approvalScenario;
    }

    public void setApprovalScenario(ApprovalScenarioDTO approvalScenario) {
        this.approvalScenario = approvalScenario;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalScenarioAreaDTO)) {
            return false;
        }

        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            (ApprovalScenarioAreaDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, approvalScenarioAreaDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "ApprovalScenarioAreaDTO{" +
            "id=" + getId() +
            ", areaId=" + getAreaId() +
            ", approvalScenario=" + getApprovalScenario() +
            "}";
    }
}

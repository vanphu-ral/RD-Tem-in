package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.Serializable;
import javax.persistence.*;
import javax.validation.constraints.*;

/**
 * Nhom ky cua tung kho, theo thu tu
 */
@Entity
@Table(name = "approval_scenario_step")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalScenarioStep implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /**
     * Thu tu ky, bat dau tu 1
     */
    @NotNull
    @Min(value = 1)
    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

    /**
     * Ma nhan vien duoc duyet o kho nay, phai la thanh vien cua approvalGroup
     */
    @Size(max = 50)
    @Column(name = "approver_user_id", length = 50)
    private String approverUserId;

    @Size(max = 255)
    @Column(name = "approver_user_name", length = 255)
    private String approverUserName;

    @ManyToOne(optional = false)
    @NotNull
    @JsonIgnoreProperties(value = { "members" }, allowSetters = true)
    private ApprovalGroup approvalGroup;

    @ManyToOne(optional = false)
    @NotNull
    @JsonIgnoreProperties(
        value = { "steps", "approvalScenario" },
        allowSetters = true
    )
    private ApprovalScenarioArea approvalScenarioArea;

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public ApprovalScenarioStep id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Integer getStepOrder() {
        return this.stepOrder;
    }

    public ApprovalScenarioStep stepOrder(Integer stepOrder) {
        this.setStepOrder(stepOrder);
        return this;
    }

    public void setStepOrder(Integer stepOrder) {
        this.stepOrder = stepOrder;
    }

    public String getApproverUserId() {
        return this.approverUserId;
    }

    public ApprovalScenarioStep approverUserId(String approverUserId) {
        this.setApproverUserId(approverUserId);
        return this;
    }

    public void setApproverUserId(String approverUserId) {
        this.approverUserId = approverUserId;
    }

    public String getApproverUserName() {
        return this.approverUserName;
    }

    public ApprovalScenarioStep approverUserName(String approverUserName) {
        this.setApproverUserName(approverUserName);
        return this;
    }

    public void setApproverUserName(String approverUserName) {
        this.approverUserName = approverUserName;
    }

    public ApprovalGroup getApprovalGroup() {
        return this.approvalGroup;
    }

    public void setApprovalGroup(ApprovalGroup approvalGroup) {
        this.approvalGroup = approvalGroup;
    }

    public ApprovalScenarioStep approvalGroup(ApprovalGroup approvalGroup) {
        this.setApprovalGroup(approvalGroup);
        return this;
    }

    public ApprovalScenarioArea getApprovalScenarioArea() {
        return this.approvalScenarioArea;
    }

    public void setApprovalScenarioArea(
        ApprovalScenarioArea approvalScenarioArea
    ) {
        this.approvalScenarioArea = approvalScenarioArea;
    }

    public ApprovalScenarioStep approvalScenarioArea(
        ApprovalScenarioArea approvalScenarioArea
    ) {
        this.setApprovalScenarioArea(approvalScenarioArea);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalScenarioStep)) {
            return false;
        }
        return (
            getId() != null &&
            getId().equals(((ApprovalScenarioStep) o).getId())
        );
    }

    @Override
    public int hashCode() {
        // see https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "ApprovalScenarioStep{" +
            "id=" + getId() +
            ", stepOrder=" + getStepOrder() +
            ", approverUserId='" + getApproverUserId() + "'" +
            "}";
    }
}

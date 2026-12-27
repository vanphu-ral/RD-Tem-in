package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import java.io.Serializable;
import java.util.HashSet;
import java.util.Set;
import javax.persistence.*;
import javax.validation.constraints.*;

/**
 * Kho ap dung kich ban. Mot kho co the thuoc nhieu kich ban; trong mot kich ban khong trung (area_id, apply_as)
 */
@Entity
@Table(name = "approval_scenario_area")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalScenarioArea implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /**
     * ID kho nhan
     */
    @NotNull
    @Column(name = "area_id", nullable = false)
    private Long areaId;

    /**
     * Ap dung khi kho la kho nhan (IMPORT) hay kho xuat (EXPORT)
     */
    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "apply_as", nullable = false)
    private ApprovalApplyAs applyAs;

    @OneToMany(fetch = FetchType.LAZY, mappedBy = "approvalScenarioArea")
    @JsonIgnoreProperties(
        value = { "approvalGroup", "approvalScenarioArea" },
        allowSetters = true
    )
    private Set<ApprovalScenarioStep> steps = new HashSet<>();

    @ManyToOne(optional = false)
    @NotNull
    @JsonIgnoreProperties(value = { "areas" }, allowSetters = true)
    private ApprovalScenario approvalScenario;

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public ApprovalScenarioArea id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getAreaId() {
        return this.areaId;
    }

    public ApprovalScenarioArea areaId(Long areaId) {
        this.setAreaId(areaId);
        return this;
    }

    public void setAreaId(Long areaId) {
        this.areaId = areaId;
    }

    public ApprovalApplyAs getApplyAs() {
        return this.applyAs;
    }

    public ApprovalScenarioArea applyAs(ApprovalApplyAs applyAs) {
        this.setApplyAs(applyAs);
        return this;
    }

    public void setApplyAs(ApprovalApplyAs applyAs) {
        this.applyAs = applyAs;
    }

    public Set<ApprovalScenarioStep> getSteps() {
        return this.steps;
    }

    public void setSteps(Set<ApprovalScenarioStep> approvalScenarioSteps) {
        if (this.steps != null) {
            this.steps.forEach(i -> i.setApprovalScenarioArea(null));
        }
        if (approvalScenarioSteps != null) {
            approvalScenarioSteps.forEach(i -> i.setApprovalScenarioArea(this));
        }
        this.steps = approvalScenarioSteps;
    }

    public ApprovalScenarioArea steps(
        Set<ApprovalScenarioStep> approvalScenarioSteps
    ) {
        this.setSteps(approvalScenarioSteps);
        return this;
    }

    public ApprovalScenarioArea addSteps(
        ApprovalScenarioStep approvalScenarioStep
    ) {
        this.steps.add(approvalScenarioStep);
        approvalScenarioStep.setApprovalScenarioArea(this);
        return this;
    }

    public ApprovalScenarioArea removeSteps(
        ApprovalScenarioStep approvalScenarioStep
    ) {
        this.steps.remove(approvalScenarioStep);
        approvalScenarioStep.setApprovalScenarioArea(null);
        return this;
    }

    public ApprovalScenario getApprovalScenario() {
        return this.approvalScenario;
    }

    public void setApprovalScenario(ApprovalScenario approvalScenario) {
        this.approvalScenario = approvalScenario;
    }

    public ApprovalScenarioArea approvalScenario(
        ApprovalScenario approvalScenario
    ) {
        this.setApprovalScenario(approvalScenario);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalScenarioArea)) {
            return false;
        }
        return (
            getId() != null &&
            getId().equals(((ApprovalScenarioArea) o).getId())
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
        return "ApprovalScenarioArea{" +
            "id=" + getId() +
            ", areaId=" + getAreaId() +
            ", applyAs='" + getApplyAs() + "'" +
            "}";
    }
}

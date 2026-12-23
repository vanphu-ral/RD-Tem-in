package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.mycompany.myapp.domain.enumeration.ApprovalScenarioStatus;
import java.io.Serializable;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import javax.persistence.*;
import javax.validation.constraints.*;

/**
 * Kich ban nguoi duyet
 */
@Entity
@Table(name = "approval_scenario")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalScenario implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /**
     * Ten kich ban, vi du KB-LED
     */
    @NotNull
    @Size(max = 255)
    @Column(name = "name", length = 255, nullable = false, unique = true)
    private String name;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ApprovalScenarioStatus status;

    @NotNull
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @NotNull
    @Size(max = 50)
    @Column(name = "created_by", length = 50, nullable = false)
    private String createdBy;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Size(max = 50)
    @Column(name = "updated_by", length = 50)
    private String updatedBy;

    @OneToMany(fetch = FetchType.LAZY, mappedBy = "approvalScenario")
    @JsonIgnoreProperties(
        value = { "steps", "approvalScenario" },
        allowSetters = true
    )
    private Set<ApprovalScenarioArea> areas = new HashSet<>();

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public ApprovalScenario id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return this.name;
    }

    public ApprovalScenario name(String name) {
        this.setName(name);
        return this;
    }

    public void setName(String name) {
        this.name = name;
    }

    public ApprovalScenarioStatus getStatus() {
        return this.status;
    }

    public ApprovalScenario status(ApprovalScenarioStatus status) {
        this.setStatus(status);
        return this;
    }

    public void setStatus(ApprovalScenarioStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return this.createdAt;
    }

    public ApprovalScenario createdAt(Instant createdAt) {
        this.setCreatedAt(createdAt);
        return this;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getCreatedBy() {
        return this.createdBy;
    }

    public ApprovalScenario createdBy(String createdBy) {
        this.setCreatedBy(createdBy);
        return this;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public Instant getUpdatedAt() {
        return this.updatedAt;
    }

    public ApprovalScenario updatedAt(Instant updatedAt) {
        this.setUpdatedAt(updatedAt);
        return this;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getUpdatedBy() {
        return this.updatedBy;
    }

    public ApprovalScenario updatedBy(String updatedBy) {
        this.setUpdatedBy(updatedBy);
        return this;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Set<ApprovalScenarioArea> getAreas() {
        return this.areas;
    }

    public void setAreas(Set<ApprovalScenarioArea> approvalScenarioAreas) {
        if (this.areas != null) {
            this.areas.forEach(i -> i.setApprovalScenario(null));
        }
        if (approvalScenarioAreas != null) {
            approvalScenarioAreas.forEach(i -> i.setApprovalScenario(this));
        }
        this.areas = approvalScenarioAreas;
    }

    public ApprovalScenario areas(
        Set<ApprovalScenarioArea> approvalScenarioAreas
    ) {
        this.setAreas(approvalScenarioAreas);
        return this;
    }

    public ApprovalScenario addAreas(
        ApprovalScenarioArea approvalScenarioArea
    ) {
        this.areas.add(approvalScenarioArea);
        approvalScenarioArea.setApprovalScenario(this);
        return this;
    }

    public ApprovalScenario removeAreas(
        ApprovalScenarioArea approvalScenarioArea
    ) {
        this.areas.remove(approvalScenarioArea);
        approvalScenarioArea.setApprovalScenario(null);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalScenario)) {
            return false;
        }
        return (
            getId() != null && getId().equals(((ApprovalScenario) o).getId())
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
        return "ApprovalScenario{" +
            "id=" + getId() +
            ", name='" + getName() + "'" +
            ", status='" + getStatus() + "'" +
            ", createdAt='" + getCreatedAt() + "'" +
            ", createdBy='" + getCreatedBy() + "'" +
            ", updatedAt='" + getUpdatedAt() + "'" +
            ", updatedBy='" + getUpdatedBy() + "'" +
            "}";
    }
}

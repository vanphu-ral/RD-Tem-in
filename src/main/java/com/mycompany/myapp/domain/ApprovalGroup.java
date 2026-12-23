package com.mycompany.myapp.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.Serializable;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import javax.persistence.*;
import javax.validation.constraints.*;

/**
 * Nhom ky duyet
 */
@Entity
@Table(name = "approval_group")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalGroup implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /**
     * Ten nhom
     */
    @NotNull
    @Size(max = 255)
    @Column(name = "name", length = 255, nullable = false, unique = true)
    private String name;

    /**
     * Tieu de o ky tren ban in
     */
    @NotNull
    @Size(max = 50)
    @Column(name = "print_title", length = 50, nullable = false)
    private String printTitle;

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

    @OneToMany(fetch = FetchType.LAZY, mappedBy = "approvalGroup")
    @JsonIgnoreProperties(value = { "approvalGroup" }, allowSetters = true)
    private Set<ApprovalGroupMember> members = new HashSet<>();

    // jhipster-needle-entity-add-field - JHipster will add fields here

    public Long getId() {
        return this.id;
    }

    public ApprovalGroup id(Long id) {
        this.setId(id);
        return this;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return this.name;
    }

    public ApprovalGroup name(String name) {
        this.setName(name);
        return this;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPrintTitle() {
        return this.printTitle;
    }

    public ApprovalGroup printTitle(String printTitle) {
        this.setPrintTitle(printTitle);
        return this;
    }

    public void setPrintTitle(String printTitle) {
        this.printTitle = printTitle;
    }

    public Instant getCreatedAt() {
        return this.createdAt;
    }

    public ApprovalGroup createdAt(Instant createdAt) {
        this.setCreatedAt(createdAt);
        return this;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getCreatedBy() {
        return this.createdBy;
    }

    public ApprovalGroup createdBy(String createdBy) {
        this.setCreatedBy(createdBy);
        return this;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public Instant getUpdatedAt() {
        return this.updatedAt;
    }

    public ApprovalGroup updatedAt(Instant updatedAt) {
        this.setUpdatedAt(updatedAt);
        return this;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getUpdatedBy() {
        return this.updatedBy;
    }

    public ApprovalGroup updatedBy(String updatedBy) {
        this.setUpdatedBy(updatedBy);
        return this;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Set<ApprovalGroupMember> getMembers() {
        return this.members;
    }

    public void setMembers(Set<ApprovalGroupMember> approvalGroupMembers) {
        if (this.members != null) {
            this.members.forEach(i -> i.setApprovalGroup(null));
        }
        if (approvalGroupMembers != null) {
            approvalGroupMembers.forEach(i -> i.setApprovalGroup(this));
        }
        this.members = approvalGroupMembers;
    }

    public ApprovalGroup members(
        Set<ApprovalGroupMember> approvalGroupMembers
    ) {
        this.setMembers(approvalGroupMembers);
        return this;
    }

    public ApprovalGroup addMembers(ApprovalGroupMember approvalGroupMember) {
        this.members.add(approvalGroupMember);
        approvalGroupMember.setApprovalGroup(this);
        return this;
    }

    public ApprovalGroup removeMembers(
        ApprovalGroupMember approvalGroupMember
    ) {
        this.members.remove(approvalGroupMember);
        approvalGroupMember.setApprovalGroup(null);
        return this;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalGroup)) {
            return false;
        }
        return getId() != null && getId().equals(((ApprovalGroup) o).getId());
    }

    @Override
    public int hashCode() {
        // see https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "ApprovalGroup{" +
            "id=" + getId() +
            ", name='" + getName() + "'" +
            ", printTitle='" + getPrintTitle() + "'" +
            ", createdAt='" + getCreatedAt() + "'" +
            ", createdBy='" + getCreatedBy() + "'" +
            ", updatedAt='" + getUpdatedAt() + "'" +
            ", updatedBy='" + getUpdatedBy() + "'" +
            "}";
    }
}

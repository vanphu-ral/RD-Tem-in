package com.mycompany.myapp.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.io.Serializable;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link com.mycompany.myapp.domain.ApprovalGroupMember} entity.
 */
@Schema(description = "Thanh vien cua nhom ky duyet")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class ApprovalGroupMemberDTO implements Serializable {

    private Long id;

    @NotNull
    @Size(max = 50)
    private String userId;

    @Size(max = 255)
    private String userName;

    @NotNull
    private ApprovalGroupDTO approvalGroup;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public ApprovalGroupDTO getApprovalGroup() {
        return approvalGroup;
    }

    public void setApprovalGroup(ApprovalGroupDTO approvalGroup) {
        this.approvalGroup = approvalGroup;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ApprovalGroupMemberDTO)) {
            return false;
        }

        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            (ApprovalGroupMemberDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, approvalGroupMemberDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "ApprovalGroupMemberDTO{" +
            "id=" + getId() +
            ", userId='" + getUserId() + "'" +
            ", userName='" + getUserName() + "'" +
            ", approvalGroup=" + getApprovalGroup() +
            "}";
    }
}

package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link ApprovalGroupMember} and its DTO {@link ApprovalGroupMemberDTO}.
 */
@Mapper(componentModel = "spring")
public interface ApprovalGroupMemberMapper
    extends EntityMapper<ApprovalGroupMemberDTO, ApprovalGroupMember> {
    @Mapping(
        target = "approvalGroup",
        source = "approvalGroup",
        qualifiedByName = "approvalGroupName"
    )
    ApprovalGroupMemberDTO toDto(ApprovalGroupMember s);

    @Named("approvalGroupName")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "name", source = "name")
    ApprovalGroupDTO toDtoApprovalGroupName(ApprovalGroup approvalGroup);
}

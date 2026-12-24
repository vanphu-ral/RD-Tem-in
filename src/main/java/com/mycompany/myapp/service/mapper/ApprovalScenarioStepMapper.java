package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.domain.ApprovalScenarioStep;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import com.mycompany.myapp.service.dto.ApprovalScenarioAreaDTO;
import com.mycompany.myapp.service.dto.ApprovalScenarioStepDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link ApprovalScenarioStep} and its DTO {@link ApprovalScenarioStepDTO}.
 */
@Mapper(componentModel = "spring")
public interface ApprovalScenarioStepMapper
    extends EntityMapper<ApprovalScenarioStepDTO, ApprovalScenarioStep> {
    @Mapping(
        target = "approvalGroup",
        source = "approvalGroup",
        qualifiedByName = "approvalGroupName"
    )
    @Mapping(
        target = "approvalScenarioArea",
        source = "approvalScenarioArea",
        qualifiedByName = "approvalScenarioAreaAreaId"
    )
    ApprovalScenarioStepDTO toDto(ApprovalScenarioStep s);

    @Named("approvalGroupName")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "name", source = "name")
    ApprovalGroupDTO toDtoApprovalGroupName(ApprovalGroup approvalGroup);

    @Named("approvalScenarioAreaAreaId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "areaId", source = "areaId")
    @Mapping(target = "applyAs", source = "applyAs")
    ApprovalScenarioAreaDTO toDtoApprovalScenarioAreaAreaId(
        ApprovalScenarioArea approvalScenarioArea
    );
}

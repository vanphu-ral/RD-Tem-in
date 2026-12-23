package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.service.dto.ApprovalScenarioAreaDTO;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link ApprovalScenarioArea} and its DTO {@link ApprovalScenarioAreaDTO}.
 */
@Mapper(componentModel = "spring")
public interface ApprovalScenarioAreaMapper
    extends EntityMapper<ApprovalScenarioAreaDTO, ApprovalScenarioArea> {
    @Mapping(
        target = "approvalScenario",
        source = "approvalScenario",
        qualifiedByName = "approvalScenarioName"
    )
    ApprovalScenarioAreaDTO toDto(ApprovalScenarioArea s);

    @Named("approvalScenarioName")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "name", source = "name")
    ApprovalScenarioDTO toDtoApprovalScenarioName(
        ApprovalScenario approvalScenario
    );
}

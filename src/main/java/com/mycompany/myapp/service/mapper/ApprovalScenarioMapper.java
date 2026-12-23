package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link ApprovalScenario} and its DTO {@link ApprovalScenarioDTO}.
 */
@Mapper(componentModel = "spring")
public interface ApprovalScenarioMapper
    extends EntityMapper<ApprovalScenarioDTO, ApprovalScenario> {}

package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link ApprovalGroup} and its DTO {@link ApprovalGroupDTO}.
 */
@Mapper(componentModel = "spring")
public interface ApprovalGroupMapper
    extends EntityMapper<ApprovalGroupDTO, ApprovalGroup> {}

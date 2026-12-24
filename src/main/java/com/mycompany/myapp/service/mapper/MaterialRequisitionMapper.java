package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link MaterialRequisition} and its DTO {@link MaterialRequisitionDTO}.
 */
@Mapper(componentModel = "spring")
public interface MaterialRequisitionMapper
    extends EntityMapper<MaterialRequisitionDTO, MaterialRequisition> {}

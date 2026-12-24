package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link MaterialRequisitionItem} and its DTO {@link MaterialRequisitionItemDTO}.
 */
@Mapper(componentModel = "spring")
public interface MaterialRequisitionItemMapper
    extends EntityMapper<MaterialRequisitionItemDTO, MaterialRequisitionItem> {
    @Mapping(
        target = "materialRequisition",
        source = "materialRequisition",
        qualifiedByName = "materialRequisitionId"
    )
    MaterialRequisitionItemDTO toDto(MaterialRequisitionItem s);

    @Named("materialRequisitionId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    MaterialRequisitionDTO toDtoMaterialRequisitionId(
        MaterialRequisition materialRequisition
    );
}

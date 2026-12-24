package com.mycompany.myapp.service.mapper;

import com.mycompany.myapp.domain.MaterialRequisitionDetail;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.service.dto.MaterialRequisitionDetailDTO;
import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link MaterialRequisitionDetail} and its DTO {@link MaterialRequisitionDetailDTO}.
 */
@Mapper(componentModel = "spring")
public interface MaterialRequisitionDetailMapper
    extends
        EntityMapper<MaterialRequisitionDetailDTO, MaterialRequisitionDetail> {
    @Mapping(
        target = "materialRequisitionItem",
        source = "materialRequisitionItem",
        qualifiedByName = "materialRequisitionItemId"
    )
    MaterialRequisitionDetailDTO toDto(MaterialRequisitionDetail s);

    @Named("materialRequisitionItemId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    MaterialRequisitionItemDTO toDtoMaterialRequisitionItemId(
        MaterialRequisitionItem materialRequisitionItem
    );
}

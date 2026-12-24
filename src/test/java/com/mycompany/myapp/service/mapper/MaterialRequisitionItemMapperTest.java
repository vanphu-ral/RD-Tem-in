package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.MaterialRequisitionItemAsserts.*;
import static com.mycompany.myapp.domain.MaterialRequisitionItemTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class MaterialRequisitionItemMapperTest {

    private MaterialRequisitionItemMapper materialRequisitionItemMapper;

    @BeforeEach
    void setUp() {
        materialRequisitionItemMapper = new MaterialRequisitionItemMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getMaterialRequisitionItemSample1();
        var actual = materialRequisitionItemMapper.toEntity(
            materialRequisitionItemMapper.toDto(expected)
        );
        assertMaterialRequisitionItemAllPropertiesEquals(expected, actual);
    }
}

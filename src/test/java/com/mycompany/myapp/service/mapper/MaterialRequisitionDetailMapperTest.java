package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.MaterialRequisitionDetailAsserts.*;
import static com.mycompany.myapp.domain.MaterialRequisitionDetailTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class MaterialRequisitionDetailMapperTest {

    private MaterialRequisitionDetailMapper materialRequisitionDetailMapper;

    @BeforeEach
    void setUp() {
        materialRequisitionDetailMapper =
            new MaterialRequisitionDetailMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getMaterialRequisitionDetailSample1();
        var actual = materialRequisitionDetailMapper.toEntity(
            materialRequisitionDetailMapper.toDto(expected)
        );
        assertMaterialRequisitionDetailAllPropertiesEquals(expected, actual);
    }
}

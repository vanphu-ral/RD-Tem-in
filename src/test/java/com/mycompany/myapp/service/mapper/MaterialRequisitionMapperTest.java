package com.mycompany.myapp.service.mapper;

import static com.mycompany.myapp.domain.MaterialRequisitionAsserts.*;
import static com.mycompany.myapp.domain.MaterialRequisitionTestSamples.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class MaterialRequisitionMapperTest {

    private MaterialRequisitionMapper materialRequisitionMapper;

    @BeforeEach
    void setUp() {
        materialRequisitionMapper = new MaterialRequisitionMapperImpl();
    }

    @Test
    void shouldConvertToDtoAndBack() {
        var expected = getMaterialRequisitionSample1();
        var actual = materialRequisitionMapper.toEntity(
            materialRequisitionMapper.toDto(expected)
        );
        assertMaterialRequisitionAllPropertiesEquals(expected, actual);
    }
}

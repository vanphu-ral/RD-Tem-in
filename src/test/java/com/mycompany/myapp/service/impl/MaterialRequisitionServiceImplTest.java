package com.mycompany.myapp.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapperImpl;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MaterialRequisitionServiceImplTest {

    @Mock
    private MaterialRequisitionRepository repository;

    private MaterialRequisitionServiceImpl service;

    private String insertedCode;

    @BeforeEach
    void setUp() {
        service = new MaterialRequisitionServiceImpl(
            repository,
            new MaterialRequisitionMapperImpl()
        );
        when(repository.save(any())).thenAnswer(i -> {
                MaterialRequisition requisition = i.getArgument(0);
                insertedCode = requisition.getRequestCode();
                requisition.setId(15L);
                return requisition;
            });
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = { "", "  " })
    void blankCodeBecomesId(String requestCode) {
        assertThat(service.save(dto(requestCode)).getRequestCode()).isEqualTo(
            "15"
        );
        assertThat(insertedCode).isNull();
    }

    @Test
    void givenCodeIsKept() {
        assertThat(service.save(dto("YC-1")).getRequestCode()).isEqualTo(
            "YC-1"
        );
        assertThat(insertedCode).isEqualTo("YC-1");
    }

    @Test
    void rejectsWhenIdIsAlreadyUsedAsCode() {
        when(repository.existsByRequestCodeAndIdNot("15", 15L)).thenReturn(
            true
        );

        assertThatThrownBy(() -> service.save(dto(null))).isInstanceOf(
            BadRequestAlertException.class
        );
    }

    private static MaterialRequisitionDTO dto(String requestCode) {
        MaterialRequisitionDTO dto = new MaterialRequisitionDTO();
        dto.setRequestCode(requestCode);
        return dto;
    }
}

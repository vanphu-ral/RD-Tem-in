package com.mycompany.myapp.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.repository.WarehouseTransferDetailRepository;
import com.mycompany.myapp.service.dto.MaterialRequisitionFullDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapperImpl;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class MaterialRequisitionFullServiceTest {

    @Mock
    private MaterialRequisitionRepository requisitionRepository;

    @Mock
    private MaterialRequisitionItemRepository itemRepository;

    @Mock
    private WarehouseTransferDetailRepository detailRepository;

    private MaterialRequisitionFullService service;

    @BeforeEach
    void setUp() {
        service = new MaterialRequisitionFullService(
            requisitionRepository,
            itemRepository,
            detailRepository,
            new MaterialRequisitionMapperImpl()
        );
    }

    @Test
    void createUsesIdAsCodeWhenBlankAndComputesTotals() {
        saveAssignsId(15L);
        when(itemRepository.saveAllAndFlush(any())).thenAnswer(i ->
            i.getArgument(0)
        );
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setRequestCode(" ");
        dto.setItems(
            List.of(
                item(null, "A", "1.5"),
                item(null, "A", "2"),
                item(null, "B", "3")
            )
        );

        MaterialRequisitionFullDTO result = service.create(dto);

        assertThat(result.getRequestCode()).isEqualTo("15");
        assertThat(result.getStatus()).isEqualTo("DRAFT");
        assertThat(result.getItemCount()).isEqualTo(2);
        assertThat(result.getTotalQuantity()).isEqualTo(7);
        assertThat(result.getItems()).hasSize(3);
    }

    @Test
    void createKeepsGivenCode() {
        saveAssignsId(15L);
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setRequestCode("YC-1");
        dto.setItems(List.of());

        assertThat(service.create(dto).getRequestCode()).isEqualTo("YC-1");
    }

    @Test
    void createPlanningSkipsApproval() {
        saveAssignsId(15L);
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setSource("PLANNING");
        dto.setStatus("PENDING");
        dto.setRequestCode("WO-1");
        dto.setItems(List.of());

        assertThat(service.create(dto).getStatus()).isEqualTo("APPROVED");
    }

    @Test
    void createRejectsWhenIdIsAlreadyUsedAsCode() {
        saveAssignsId(15L);
        when(
            requisitionRepository.existsByRequestCodeAndIdNot("15", 15L)
        ).thenReturn(true);
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setItems(List.of());

        assertThatThrownBy(() -> service.create(dto)).isInstanceOf(
            BadRequestAlertException.class
        );
    }

    @Test
    void createRejectsDuplicateCode() {
        when(
            requisitionRepository.existsByRequestCodeAndIdNot("YC-1", -1L)
        ).thenReturn(true);
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setRequestCode("YC-1");
        dto.setItems(List.of());

        assertThatThrownBy(() -> service.create(dto)).isInstanceOf(
            BadRequestAlertException.class
        );
    }

    @Test
    void updateRejectsItemOfAnotherRequisition() {
        existing("DRAFT");
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setItems(List.of(item(99L, "A", "1")));

        assertThatThrownBy(() -> service.update(1L, dto)).isInstanceOf(
            BadRequestAlertException.class
        );
    }

    @Test
    void updateKeepsItemThatAlreadyHasReels() {
        existing("DRAFT");
        MaterialRequisitionItem old = new MaterialRequisitionItem();
        old.setId(5L);
        when(
            itemRepository.findByMaterialRequisitionIdOrderByIdAsc(1L)
        ).thenReturn(List.of(old));
        when(
            detailRepository.existsByMaterialRequisitionItemIdIn(any())
        ).thenReturn(true);
        MaterialRequisitionFullDTO dto = new MaterialRequisitionFullDTO();
        dto.setItems(List.of());

        assertThatThrownBy(() -> service.update(1L, dto)).isInstanceOf(
            ResponseStatusException.class
        );
        verify(itemRepository, never()).deleteAll(any());
    }

    @Test
    void onlyDraftCanBeDeleted() {
        MaterialRequisition pending = existing("PENDING");
        assertThatThrownBy(() -> service.deleteDraft(1L)).isInstanceOf(
            ResponseStatusException.class
        );
        assertThat(pending.getDeletedAt()).isNull();

        MaterialRequisition draft = existing("DRAFT");
        service.deleteDraft(1L);
        assertThat(draft.getDeletedAt()).isNotNull();
        assertThat(draft.getDeletedBy()).isEqualTo("system");
    }

    @Test
    void deletedRequisitionIsNotFound() {
        MaterialRequisition deleted = new MaterialRequisition();
        deleted.setDeletedAt(Instant.now());
        when(requisitionRepository.findById(1L)).thenReturn(
            Optional.of(deleted)
        );

        assertThatThrownBy(() -> service.findOne(1L)).isInstanceOf(
            ResponseStatusException.class
        );
    }

    private void saveAssignsId(Long id) {
        when(requisitionRepository.save(any())).thenAnswer(i -> {
                MaterialRequisition requisition = i.getArgument(0);
                requisition.setId(id);
                return requisition;
            });
    }

    private MaterialRequisition existing(String status) {
        MaterialRequisition requisition = new MaterialRequisition();
        requisition.setId(1L);
        requisition.setRequestCode("WMS-2612-001");
        requisition.setStatus(status);
        when(requisitionRepository.findOneForUpdateById(1L)).thenReturn(
            Optional.of(requisition)
        );
        lenient()
            .when(requisitionRepository.save(any()))
            .thenAnswer(i -> i.getArgument(0));
        return requisition;
    }

    private static MaterialRequisitionFullDTO.Item item(
        Long id,
        String code,
        String quantity
    ) {
        MaterialRequisitionFullDTO.Item item =
            new MaterialRequisitionFullDTO.Item();
        item.setId(id);
        item.setItemCode(code);
        item.setQuantity(new BigDecimal(quantity));
        return item;
    }
}

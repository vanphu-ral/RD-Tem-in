package com.mycompany.myapp.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.domain.WarehouseTransferDetail;
import com.mycompany.myapp.domain.WarehouseTransferSession;
import com.mycompany.myapp.domain.WhtsMr;
import com.mycompany.myapp.repository.*;
import com.mycompany.myapp.service.MaterialRequisitionFullService;
import com.mycompany.myapp.service.dto.WarehouseTransferDetailDTO;
import com.mycompany.myapp.service.dto.WarehouseTransferSessionDTO;
import com.mycompany.myapp.service.dto.WarehouseTransferSummaryDTO;
import com.mycompany.myapp.service.mapper.WarehouseTransferDetailMapperImpl;
import com.mycompany.myapp.service.mapper.WarehouseTransferSessionMapperImpl;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

/** Lien ket phien chuyen kho - phieu de nghi linh - reel. */
@ExtendWith(MockitoExtension.class)
class WarehouseTransferRequisitionLinkTest {

    private static final Long SESSION_ID = 1L;

    @Mock
    private WarehouseTransferSessionRepository sessionRepository;

    @Mock
    private OwtqWarehouseTransferSessionRepository owtqRepository;

    @Mock
    private ScanPalletRepository scanPalletRepository;

    @Mock
    private PalletBoxMappingRepository palletBoxMappingRepository;

    @Mock
    private WarehouseTransferDetailRepository detailRepository;

    @Mock
    private WhtsMrRepository whtsMrRepository;

    @Mock
    private MaterialRequisitionRepository requisitionRepository;

    @Mock
    private MaterialRequisitionItemRepository itemRepository;

    @Mock
    private MaterialRequisitionFullService requisitionFullService;

    private final List<WhtsMr> links = new ArrayList<>();
    private WarehouseTransferSessionServiceImpl sessionService;
    private WarehouseTransferDetailServiceImpl detailService;

    @BeforeEach
    void setUp() {
        sessionService = new WarehouseTransferSessionServiceImpl(
            sessionRepository,
            owtqRepository,
            scanPalletRepository,
            palletBoxMappingRepository,
            detailRepository,
            whtsMrRepository,
            requisitionRepository,
            requisitionFullService,
            new WarehouseTransferSessionMapperImpl()
        );
        detailService = new WarehouseTransferDetailServiceImpl(
            detailRepository,
            requisitionRepository,
            itemRepository,
            whtsMrRepository,
            new WarehouseTransferDetailMapperImpl()
        );

        lenient()
            .when(sessionRepository.save(any()))
            .thenAnswer(i ->
                ((WarehouseTransferSession) i.getArgument(0)).id(SESSION_ID)
            );
        lenient()
            .when(detailRepository.save(any()))
            .thenAnswer(i -> i.getArgument(0));
        lenient()
            .when(
                whtsMrRepository.findByWarehouseTransferSessionIdOrderByIdAsc(
                    SESSION_ID
                )
            )
            .thenAnswer(i -> new ArrayList<>(links));
        lenient()
            .when(whtsMrRepository.saveAll(any()))
            .thenAnswer(i -> {
                List<WhtsMr> added = i.getArgument(0);
                links.addAll(added);
                return added;
            });
        lenient()
            .doAnswer(i -> links.removeAll((List<?>) i.getArgument(0)))
            .when(whtsMrRepository)
            .deleteAll(any());
        lenient()
            .when(requisitionRepository.findById(anyLong()))
            .thenReturn(Optional.of(new MaterialRequisition()));
    }

    @Test
    void createLinksEachRequisitionOnce() {
        WarehouseTransferSessionDTO result = sessionService.save(
            session(List.of(10L, 11L, 10L))
        );

        assertThat(result.getMaterialRequisitionIds()).containsExactly(
            10L,
            11L
        );
    }

    @Test
    void createRejectsDeletedRequisition() {
        MaterialRequisition deleted = new MaterialRequisition();
        deleted.setDeletedAt(Instant.now());
        when(requisitionRepository.findById(10L)).thenReturn(
            Optional.of(deleted)
        );

        assertThatThrownBy(() ->
            sessionService.save(session(List.of(10L)))
        ).isInstanceOf(BadRequestAlertException.class);
        assertThat(links).isEmpty();
    }

    @Test
    void updateWithoutIdsKeepsLinks() {
        link(10L);

        assertThat(
            sessionService.update(session(null)).getMaterialRequisitionIds()
        ).containsExactly(10L);
    }

    @Test
    void updateReplacesLinks() {
        link(10L);
        link(11L);

        sessionService.update(session(List.of(11L, 12L)));

        assertThat(
            links
                .stream()
                .map(WhtsMr::getMaterialRequisitionId)
                .collect(Collectors.toList())
        ).containsExactly(11L, 12L);
    }

    @Test
    void updateCannotDropRequisitionThatHasReels() {
        link(10L);
        when(
            detailRepository.existsByWarehouseTransferSession_IdAndMaterialRequisitionIdIn(
                SESSION_ID,
                List.of(10L)
            )
        ).thenReturn(true);

        assertThatThrownBy(() ->
            sessionService.update(session(List.of()))
        ).isInstanceOf(ResponseStatusException.class);
        assertThat(links).hasSize(1);
    }

    @Test
    void detailTakesRequisitionFromItem() {
        item(5L, 10L);
        inSession(10L);

        WarehouseTransferDetailDTO result = detailService.save(
            detail(5L, null)
        );

        assertThat(result.getMaterialRequisitionItemId()).isEqualTo(5L);
        assertThat(result.getMaterialRequisitionId()).isEqualTo(10L);
    }

    @Test
    void detailRejectsItemOfAnotherRequisition() {
        item(5L, 10L);

        assertThatThrownBy(() ->
            detailService.save(detail(5L, 11L))
        ).isInstanceOf(BadRequestAlertException.class);
        verify(detailRepository, never()).save(any());
    }

    @Test
    void detailRejectsRequisitionOutsideSession() {
        item(5L, 10L);

        assertThatThrownBy(() ->
            detailService.save(detail(5L, null))
        ).isInstanceOf(BadRequestAlertException.class);
        verify(detailRepository, never()).save(any());
    }

    @Test
    void detailWithoutRequisitionIsStillSaved() {
        assertThat(
            detailService.save(detail(null, null)).getMaterialRequisitionId()
        ).isNull();
    }

    @Test
    void summaryIsLookedUpByRequestCode() {
        MaterialRequisition requisition = new MaterialRequisition();
        requisition.setId(10L);
        requisition.setRequestCode("YC-1");
        requisition.setSource("WMS");
        when(requisitionRepository.findByRequestCode("YC-1")).thenReturn(
            Optional.of(requisition)
        );
        when(detailRepository.countByMaterialRequisitionId(10L)).thenReturn(2L);
        when(
            detailRepository.sumInitialQuantityByMaterialRequisitionId(10L)
        ).thenReturn(30L);

        assertThat(detailService.getSummaryByRequestCode("YC-1")).contains(
            new WarehouseTransferSummaryDTO("YC-1", "WMS", 2, 30)
        );
        assertThat(detailService.getSummaryByRequestCode("khac")).isEmpty();
    }

    @Test
    void patchingItemMovesRequisition() {
        WarehouseTransferSession session = new WarehouseTransferSession().id(
            SESSION_ID
        );
        WarehouseTransferDetail existing = new WarehouseTransferDetail()
            .id(7L)
            .materialRequisitionItemId(5L)
            .materialRequisitionId(10L);
        existing.setWarehouseTransferSession(session);
        when(detailRepository.findById(7L)).thenReturn(Optional.of(existing));
        item(6L, 11L);
        inSession(11L);
        WarehouseTransferDetailDTO patch = new WarehouseTransferDetailDTO();
        patch.setId(7L);
        patch.setMaterialRequisitionItemId(6L);

        assertThat(
            detailService
                .partialUpdate(patch)
                .orElseThrow()
                .getMaterialRequisitionId()
        ).isEqualTo(11L);
    }

    private void link(Long requisitionId) {
        links.add(new WhtsMr(SESSION_ID, requisitionId));
    }

    private void inSession(Long requisitionId) {
        when(
            whtsMrRepository.existsByWarehouseTransferSessionIdAndMaterialRequisitionId(
                SESSION_ID,
                requisitionId
            )
        ).thenReturn(true);
    }

    private void item(Long itemId, Long requisitionId) {
        MaterialRequisition requisition = new MaterialRequisition();
        requisition.setId(requisitionId);
        MaterialRequisitionItem item =
            new MaterialRequisitionItem().materialRequisition(requisition);
        item.setId(itemId);
        when(itemRepository.findById(itemId)).thenReturn(Optional.of(item));
    }

    private static WarehouseTransferSessionDTO session(List<Long> ids) {
        WarehouseTransferSessionDTO dto = new WarehouseTransferSessionDTO();
        dto.setMaterialRequisitionIds(ids);
        return dto;
    }

    private static WarehouseTransferDetailDTO detail(
        Long itemId,
        Long requisitionId
    ) {
        WarehouseTransferDetailDTO dto = new WarehouseTransferDetailDTO();
        dto.setWarehouseTransferSessionId(SESSION_ID);
        dto.setMaterialRequisitionItemId(itemId);
        dto.setMaterialRequisitionId(requisitionId);
        return dto;
    }
}

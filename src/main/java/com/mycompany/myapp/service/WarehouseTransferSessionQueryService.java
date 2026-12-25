package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.*; // for static metamodels
import com.mycompany.myapp.domain.WarehouseTransferSession;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.repository.WarehouseTransferSessionRepository;
import com.mycompany.myapp.repository.WhtsMrRepository;
import com.mycompany.myapp.service.criteria.WarehouseTransferSessionCriteria;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.dto.WarehouseTransferSessionDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapper;
import com.mycompany.myapp.service.mapper.WarehouseTransferSessionMapper;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import javax.persistence.criteria.JoinType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tech.jhipster.service.QueryService;

/**
 * Service for executing complex queries for {@link WarehouseTransferSession} entities in the database.
 * The main input is a {@link WarehouseTransferSessionCriteria} which gets converted to {@link Specification},
 * in a way that all the filters must apply.
 * It returns a {@link Page} of {@link WarehouseTransferSessionDTO} which fulfills the criteria.
 */
@Service
@Transactional(value = "partner5TransactionManager", readOnly = true)
public class WarehouseTransferSessionQueryService
    extends QueryService<WarehouseTransferSession> {

    private final Logger log = LoggerFactory.getLogger(
        WarehouseTransferSessionQueryService.class
    );

    private final WarehouseTransferSessionRepository warehouseTransferSessionRepository;

    private final MaterialRequisitionRepository materialRequisitionRepository;

    private final MaterialRequisitionMapper materialRequisitionMapper;

    private final WhtsMrRepository whtsMrRepository;

    private final WarehouseTransferSessionMapper warehouseTransferSessionMapper;

    public WarehouseTransferSessionQueryService(
        WarehouseTransferSessionRepository warehouseTransferSessionRepository,
        MaterialRequisitionRepository materialRequisitionRepository,
        MaterialRequisitionMapper materialRequisitionMapper,
        WhtsMrRepository whtsMrRepository,
        WarehouseTransferSessionMapper warehouseTransferSessionMapper
    ) {
        this.warehouseTransferSessionRepository =
            warehouseTransferSessionRepository;
        this.materialRequisitionRepository = materialRequisitionRepository;
        this.materialRequisitionMapper = materialRequisitionMapper;
        this.whtsMrRepository = whtsMrRepository;
        this.warehouseTransferSessionMapper = warehouseTransferSessionMapper;
    }

    /**
     * Return a {@link Page} of {@link WarehouseTransferSessionDTO} which matches the criteria from the database.
     * @param criteria The object which holds all the filters, which the entities should match.
     * @param page The page, which should be returned.
     * @return the matching entities.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<WarehouseTransferSessionDTO> findByCriteria(
        WarehouseTransferSessionCriteria criteria,
        Pageable page
    ) {
        log.debug("find by criteria : {}, page: {}", criteria, page);
        final Specification<WarehouseTransferSession> specification =
            createSpecification(criteria);
        final Page<WarehouseTransferSession> sessions =
            warehouseTransferSessionRepository.findAll(specification, page);

        // Lay phieu cua ca trang trong hai cau truy van
        final Map<Long, List<Long>> requisitionIdsBySession = whtsMrRepository
            .findByWarehouseTransferSessionIdInOrderByIdAsc(
                sessions
                    .stream()
                    .map(WarehouseTransferSession::getId)
                    .collect(Collectors.toList())
            )
            .stream()
            .collect(
                Collectors.groupingBy(
                    WhtsMr::getWarehouseTransferSessionId,
                    Collectors.mapping(
                        WhtsMr::getMaterialRequisitionId,
                        Collectors.toList()
                    )
                )
            );
        final Map<Long, MaterialRequisitionDTO> requisitions =
            materialRequisitionRepository
                .findAllById(
                    requisitionIdsBySession
                        .values()
                        .stream()
                        .flatMap(List::stream)
                        .collect(Collectors.toSet())
                )
                .stream()
                .map(materialRequisitionMapper::toDto)
                .collect(
                    Collectors.toMap(
                        MaterialRequisitionDTO::getId,
                        Function.identity()
                    )
                );

        return sessions.map(session -> {
            WarehouseTransferSessionDTO dto =
                warehouseTransferSessionMapper.toDto(session);
            List<Long> ids = requisitionIdsBySession.getOrDefault(
                session.getId(),
                List.of()
            );
            dto.setMaterialRequisitionIds(ids);
            dto.setMaterialRequisitions(
                ids.stream().map(requisitions::get).collect(Collectors.toList())
            );
            return dto;
        });
    }

    /**
     * Return the number of matching entities in the database.
     * @param criteria The object which holds all the filters, which the entities should match.
     * @return the number of matching entities.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public long countByCriteria(WarehouseTransferSessionCriteria criteria) {
        log.debug("count by criteria : {}", criteria);
        final Specification<WarehouseTransferSession> specification =
            createSpecification(criteria);
        return warehouseTransferSessionRepository.count(specification);
    }

    /**
     * Function to convert {@link WarehouseTransferSessionCriteria} to a {@link Specification}
     * @param criteria The object which holds all the filters, which the entities should match.
     * @return the matching {@link Specification} of the entity.
     */
    protected Specification<WarehouseTransferSession> createSpecification(
        WarehouseTransferSessionCriteria criteria
    ) {
        Specification<WarehouseTransferSession> specification =
            Specification.where(null);
        if (criteria != null) {
            // This has to be called first, because the distinct method returns null
            if (criteria.getDistinct() != null) {
                specification = specification.and(
                    distinct(criteria.getDistinct())
                );
            }
            if (criteria.getId() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getId(),
                        WarehouseTransferSession_.id
                    )
                );
            }
            if (criteria.getStatus() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getStatus(),
                        WarehouseTransferSession_.status
                    )
                );
            }
            if (criteria.getNote() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getNote(),
                        WarehouseTransferSession_.note
                    )
                );
            }
            if (criteria.getCreatedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getCreatedAt(),
                        WarehouseTransferSession_.createdAt
                    )
                );
            }
            if (criteria.getCreatedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getCreatedBy(),
                        WarehouseTransferSession_.createdBy
                    )
                );
            }
            if (criteria.getUpdatedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getUpdatedAt(),
                        WarehouseTransferSession_.updatedAt
                    )
                );
            }
            if (criteria.getUpdatedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getUpdatedBy(),
                        WarehouseTransferSession_.updatedBy
                    )
                );
            }
            if (criteria.getDeletedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDeletedAt(),
                        WarehouseTransferSession_.deletedAt
                    )
                );
            }
            if (criteria.getDeletedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getDeletedBy(),
                        WarehouseTransferSession_.deletedBy
                    )
                );
            }
            if (criteria.getDetailsId() != null) {
                specification = specification.and(
                    buildSpecification(criteria.getDetailsId(), root ->
                        root
                            .join(
                                WarehouseTransferSession_.details,
                                JoinType.LEFT
                            )
                            .get(WarehouseTransferDetail_.id)
                    )
                );
            }
        }
        return specification;
    }
}

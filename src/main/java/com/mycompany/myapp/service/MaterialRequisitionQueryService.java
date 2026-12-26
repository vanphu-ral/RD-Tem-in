package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.*; // for static metamodels
import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.service.criteria.MaterialRequisitionCriteria;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapper;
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
 * Service for executing complex queries for {@link MaterialRequisition} entities in the database.
 * The main input is a {@link MaterialRequisitionCriteria} which gets converted to {@link Specification},
 * in a way that all the filters must apply.
 * It returns a {@link Page} of {@link MaterialRequisitionDTO} which fulfills the criteria.
 */
@Service
@Transactional(value = "partner5TransactionManager", readOnly = true)
public class MaterialRequisitionQueryService
    extends QueryService<MaterialRequisition> {

    private final Logger log = LoggerFactory.getLogger(
        MaterialRequisitionQueryService.class
    );

    private final MaterialRequisitionRepository materialRequisitionRepository;

    private final MaterialRequisitionMapper materialRequisitionMapper;

    public MaterialRequisitionQueryService(
        MaterialRequisitionRepository materialRequisitionRepository,
        MaterialRequisitionMapper materialRequisitionMapper
    ) {
        this.materialRequisitionRepository = materialRequisitionRepository;
        this.materialRequisitionMapper = materialRequisitionMapper;
    }

    /**
     * Return a {@link Page} of {@link MaterialRequisitionDTO} which matches the criteria from the database.
     * @param criteria The object which holds all the filters, which the entities should match.
     * @param page The page, which should be returned.
     * @return the matching entities.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Page<MaterialRequisitionDTO> findByCriteria(
        MaterialRequisitionCriteria criteria,
        Pageable page
    ) {
        log.debug("find by criteria : {}, page: {}", criteria, page);
        final Specification<MaterialRequisition> specification =
            createSpecification(criteria);
        return materialRequisitionRepository
            .findAll(specification, page)
            .map(materialRequisitionMapper::toDto);
    }

    /**
     * Return the number of matching entities in the database.
     * @param criteria The object which holds all the filters, which the entities should match.
     * @return the number of matching entities.
     */
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public long countByCriteria(MaterialRequisitionCriteria criteria) {
        log.debug("count by criteria : {}", criteria);
        final Specification<MaterialRequisition> specification =
            createSpecification(criteria);
        return materialRequisitionRepository.count(specification);
    }

    /**
     * Function to convert {@link MaterialRequisitionCriteria} to a {@link Specification}
     * @param criteria The object which holds all the filters, which the entities should match.
     * @return the matching {@link Specification} of the entity.
     */
    protected Specification<MaterialRequisition> createSpecification(
        MaterialRequisitionCriteria criteria
    ) {
        Specification<MaterialRequisition> specification = Specification.where(
            null
        );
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
                        MaterialRequisition_.id
                    )
                );
            }
            if (criteria.getRequestCode() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getRequestCode(),
                        MaterialRequisition_.requestCode
                    )
                );
            }
            if (criteria.getDocEntry() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocEntry(),
                        MaterialRequisition_.docEntry
                    )
                );
            }
            if (criteria.getDocNum() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocNum(),
                        MaterialRequisition_.docNum
                    )
                );
            }
            if (criteria.getDocType() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getDocType(),
                        MaterialRequisition_.docType
                    )
                );
            }
            if (criteria.getCanceled() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getCanceled(),
                        MaterialRequisition_.canceled
                    )
                );
            }
            if (criteria.getObjType() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getObjType(),
                        MaterialRequisition_.objType
                    )
                );
            }
            if (criteria.getDocDate() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocDate(),
                        MaterialRequisition_.docDate
                    )
                );
            }
            if (criteria.getDocDueDate() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocDueDate(),
                        MaterialRequisition_.docDueDate
                    )
                );
            }
            if (criteria.getTaxDate() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getTaxDate(),
                        MaterialRequisition_.taxDate
                    )
                );
            }
            if (criteria.getDocCur() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getDocCur(),
                        MaterialRequisition_.docCur
                    )
                );
            }
            if (criteria.getDocTotal() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocTotal(),
                        MaterialRequisition_.docTotal
                    )
                );
            }
            if (criteria.getDocTotalSy() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocTotalSy(),
                        MaterialRequisition_.docTotalSy
                    )
                );
            }
            if (criteria.getMax1099() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getMax1099(),
                        MaterialRequisition_.max1099
                    )
                );
            }
            if (criteria.getRef1() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getRef1(),
                        MaterialRequisition_.ref1
                    )
                );
            }
            if (criteria.getJrnlMemo() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getJrnlMemo(),
                        MaterialRequisition_.jrnlMemo
                    )
                );
            }
            if (criteria.getDocTime() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDocTime(),
                        MaterialRequisition_.docTime
                    )
                );
            }
            if (criteria.getFiller() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getFiller(),
                        MaterialRequisition_.filler
                    )
                );
            }
            if (criteria.getWhsCode() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getWhsCode(),
                        MaterialRequisition_.fromWhsCode
                    ).or(
                        buildStringSpecification(
                            criteria.getWhsCode(),
                            MaterialRequisition_.toWhsCode
                        )
                    )
                );
            }
            if (criteria.getFromWhsCode() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getFromWhsCode(),
                        MaterialRequisition_.fromWhsCode
                    )
                );
            }
            if (criteria.getToWhsCode() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getToWhsCode(),
                        MaterialRequisition_.toWhsCode
                    )
                );
            }
            if (criteria.getuPurNvGiao() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getuPurNvGiao(),
                        MaterialRequisition_.uPurNvGiao
                    )
                );
            }
            if (criteria.getuPurNvNhan() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getuPurNvNhan(),
                        MaterialRequisition_.uPurNvNhan
                    )
                );
            }
            if (criteria.getItemCount() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getItemCount(),
                        MaterialRequisition_.itemCount
                    )
                );
            }
            if (criteria.getTotalQuantity() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getTotalQuantity(),
                        MaterialRequisition_.totalQuantity
                    )
                );
            }
            if (criteria.getUserSign() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getUserSign(),
                        MaterialRequisition_.userSign
                    )
                );
            }
            if (criteria.getStationId() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getStationId(),
                        MaterialRequisition_.stationId
                    )
                );
            }
            if (criteria.getCreateDate() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getCreateDate(),
                        MaterialRequisition_.createDate
                    )
                );
            }
            if (criteria.getCreateTs() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getCreateTs(),
                        MaterialRequisition_.createTs
                    )
                );
            }
            if (criteria.getUpdateDate() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getUpdateDate(),
                        MaterialRequisition_.updateDate
                    )
                );
            }
            if (criteria.getUpdateTs() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getUpdateTs(),
                        MaterialRequisition_.updateTs
                    )
                );
            }
            if (criteria.getSource() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getSource(),
                        MaterialRequisition_.source
                    )
                );
            }
            if (criteria.getApproverScenarioId() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getApproverScenarioId(),
                        MaterialRequisition_.approverScenarioId
                    )
                );
            }
            if (criteria.getApprover() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getApprover(),
                        MaterialRequisition_.approver
                    )
                );
            }
            if (criteria.getDescription() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getDescription(),
                        MaterialRequisition_.description
                    )
                );
            }
            if (criteria.getStatus() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getStatus(),
                        MaterialRequisition_.status
                    )
                );
            }
            if (criteria.getCreatedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getCreatedBy(),
                        MaterialRequisition_.createdBy
                    )
                );
            }
            if (criteria.getCreatedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getCreatedAt(),
                        MaterialRequisition_.createdAt
                    )
                );
            }
            if (criteria.getUpdatedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getUpdatedBy(),
                        MaterialRequisition_.updatedBy
                    )
                );
            }
            if (criteria.getUpdatedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getUpdatedAt(),
                        MaterialRequisition_.updatedAt
                    )
                );
            }
            if (criteria.getDeletedBy() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getDeletedBy(),
                        MaterialRequisition_.deletedBy
                    )
                );
            }
            if (criteria.getDeletedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getDeletedAt(),
                        MaterialRequisition_.deletedAt
                    )
                );
            }
            if (criteria.getRejectedAt() != null) {
                specification = specification.and(
                    buildRangeSpecification(
                        criteria.getRejectedAt(),
                        MaterialRequisition_.rejectedAt
                    )
                );
            }
            if (criteria.getRejectReason() != null) {
                specification = specification.and(
                    buildStringSpecification(
                        criteria.getRejectReason(),
                        MaterialRequisition_.rejectReason
                    )
                );
            }
            if (criteria.getItemsId() != null) {
                specification = specification.and(
                    buildSpecification(criteria.getItemsId(), root ->
                        root
                            .join(MaterialRequisition_.items, JoinType.LEFT)
                            .get(MaterialRequisitionItem_.id)
                    )
                );
            }
        }
        return specification;
    }
}

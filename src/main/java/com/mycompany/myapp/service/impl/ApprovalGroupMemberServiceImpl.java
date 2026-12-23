package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.service.ApprovalGroupMemberService;
import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
import com.mycompany.myapp.service.mapper.ApprovalGroupMemberMapper;
import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.ApprovalGroupMember}.
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalGroupMemberServiceImpl
    implements ApprovalGroupMemberService {

    private final Logger log = LoggerFactory.getLogger(
        ApprovalGroupMemberServiceImpl.class
    );

    private final ApprovalGroupMemberRepository approvalGroupMemberRepository;

    private final ApprovalGroupMemberMapper approvalGroupMemberMapper;

    public ApprovalGroupMemberServiceImpl(
        ApprovalGroupMemberRepository approvalGroupMemberRepository,
        ApprovalGroupMemberMapper approvalGroupMemberMapper
    ) {
        this.approvalGroupMemberRepository = approvalGroupMemberRepository;
        this.approvalGroupMemberMapper = approvalGroupMemberMapper;
    }

    @Override
    public ApprovalGroupMemberDTO save(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to save ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );
        ApprovalGroupMember approvalGroupMember =
            approvalGroupMemberMapper.toEntity(approvalGroupMemberDTO);
        approvalGroupMember = approvalGroupMemberRepository.save(
            approvalGroupMember
        );
        return approvalGroupMemberMapper.toDto(approvalGroupMember);
    }

    @Override
    public ApprovalGroupMemberDTO update(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to update ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );
        ApprovalGroupMember approvalGroupMember =
            approvalGroupMemberMapper.toEntity(approvalGroupMemberDTO);
        approvalGroupMember = approvalGroupMemberRepository.save(
            approvalGroupMember
        );
        return approvalGroupMemberMapper.toDto(approvalGroupMember);
    }

    @Override
    public Optional<ApprovalGroupMemberDTO> partialUpdate(
        ApprovalGroupMemberDTO approvalGroupMemberDTO
    ) {
        log.debug(
            "Request to partially update ApprovalGroupMember : {}",
            approvalGroupMemberDTO
        );

        return approvalGroupMemberRepository
            .findById(approvalGroupMemberDTO.getId())
            .map(existingApprovalGroupMember -> {
                approvalGroupMemberMapper.partialUpdate(
                    existingApprovalGroupMember,
                    approvalGroupMemberDTO
                );

                return existingApprovalGroupMember;
            })
            .map(approvalGroupMemberRepository::save)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public List<ApprovalGroupMemberDTO> findAll() {
        log.debug("Request to get all ApprovalGroupMembers");
        return approvalGroupMemberRepository
            .findAll()
            .stream()
            .map(approvalGroupMemberMapper::toDto)
            .collect(Collectors.toCollection(LinkedList::new));
    }

    public Page<ApprovalGroupMemberDTO> findAllWithEagerRelationships(
        Pageable pageable
    ) {
        return approvalGroupMemberRepository
            .findAllWithEagerRelationships(pageable)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    @Transactional(value = "partner5TransactionManager", readOnly = true)
    public Optional<ApprovalGroupMemberDTO> findOne(Long id) {
        log.debug("Request to get ApprovalGroupMember : {}", id);
        return approvalGroupMemberRepository
            .findOneWithEagerRelationships(id)
            .map(approvalGroupMemberMapper::toDto);
    }

    @Override
    public void delete(Long id) {
        log.debug("Request to delete ApprovalGroupMember : {}", id);
        approvalGroupMemberRepository.deleteById(id);
    }
}

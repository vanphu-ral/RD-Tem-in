package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.ApprovalGroupMemberAsserts.*;
import static com.mycompany.myapp.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.service.ApprovalGroupMemberService;
import com.mycompany.myapp.service.dto.ApprovalGroupMemberDTO;
import com.mycompany.myapp.service.mapper.ApprovalGroupMemberMapper;
import java.util.ArrayList;
import java.util.Random;
import java.util.concurrent.atomic.AtomicLong;
import javax.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Integration tests for the {@link ApprovalGroupMemberResource} REST controller.
 */
@IntegrationTest
@ExtendWith(MockitoExtension.class)
@AutoConfigureMockMvc
@WithMockUser
class ApprovalGroupMemberResourceIT {

    private static final String DEFAULT_USER_ID = "AAAAAAAAAA";
    private static final String UPDATED_USER_ID = "BBBBBBBBBB";

    private static final String DEFAULT_USER_NAME = "AAAAAAAAAA";
    private static final String UPDATED_USER_NAME = "BBBBBBBBBB";

    private static final String ENTITY_API_URL = "/api/approval-group-members";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ApprovalGroupMemberRepository approvalGroupMemberRepository;

    @Mock
    private ApprovalGroupMemberRepository approvalGroupMemberRepositoryMock;

    @Autowired
    private ApprovalGroupMemberMapper approvalGroupMemberMapper;

    @Mock
    private ApprovalGroupMemberService approvalGroupMemberServiceMock;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restApprovalGroupMemberMockMvc;

    private ApprovalGroupMember approvalGroupMember;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalGroupMember createEntity(EntityManager em) {
        ApprovalGroupMember approvalGroupMember = new ApprovalGroupMember()
            .userId(DEFAULT_USER_ID)
            .userName(DEFAULT_USER_NAME);
        // Add required entity
        ApprovalGroup approvalGroup;
        if (TestUtil.findAll(em, ApprovalGroup.class).isEmpty()) {
            approvalGroup = ApprovalGroupResourceIT.createEntity(em);
            em.persist(approvalGroup);
            em.flush();
        } else {
            approvalGroup = TestUtil.findAll(em, ApprovalGroup.class).get(0);
        }
        approvalGroupMember.setApprovalGroup(approvalGroup);
        return approvalGroupMember;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalGroupMember createUpdatedEntity(EntityManager em) {
        ApprovalGroupMember approvalGroupMember = new ApprovalGroupMember()
            .userId(UPDATED_USER_ID)
            .userName(UPDATED_USER_NAME);
        // Add required entity
        ApprovalGroup approvalGroup;
        if (TestUtil.findAll(em, ApprovalGroup.class).isEmpty()) {
            approvalGroup = ApprovalGroupResourceIT.createUpdatedEntity(em);
            em.persist(approvalGroup);
            em.flush();
        } else {
            approvalGroup = TestUtil.findAll(em, ApprovalGroup.class).get(0);
        }
        approvalGroupMember.setApprovalGroup(approvalGroup);
        return approvalGroupMember;
    }

    @BeforeEach
    public void initTest() {
        approvalGroupMember = createEntity(em);
    }

    @Test
    @Transactional
    void createApprovalGroupMember() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);
        var returnedApprovalGroupMemberDTO = om.readValue(
            restApprovalGroupMemberMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(approvalGroupMemberDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ApprovalGroupMemberDTO.class
        );

        // Validate the ApprovalGroupMember in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedApprovalGroupMember = approvalGroupMemberMapper.toEntity(
            returnedApprovalGroupMemberDTO
        );
        assertApprovalGroupMemberUpdatableFieldsEquals(
            returnedApprovalGroupMember,
            getPersistedApprovalGroupMember(returnedApprovalGroupMember)
        );
    }

    @Test
    @Transactional
    void createApprovalGroupMemberWithExistingId() throws Exception {
        // Create the ApprovalGroupMember with an existing ID
        approvalGroupMember.setId(1L);
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restApprovalGroupMemberMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkUserIdIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalGroupMember.setUserId(null);

        // Create the ApprovalGroupMember, which fails.
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        restApprovalGroupMemberMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllApprovalGroupMembers() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        // Get all the approvalGroupMemberList
        restApprovalGroupMemberMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(approvalGroupMember.getId().intValue())
                )
            )
            .andExpect(jsonPath("$.[*].userId").value(hasItem(DEFAULT_USER_ID)))
            .andExpect(
                jsonPath("$.[*].userName").value(hasItem(DEFAULT_USER_NAME))
            );
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalGroupMembersWithEagerRelationshipsIsEnabled()
        throws Exception {
        when(
            approvalGroupMemberServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalGroupMemberMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=true"))
            .andExpect(status().isOk());

        verify(
            approvalGroupMemberServiceMock,
            times(1)
        ).findAllWithEagerRelationships(any());
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalGroupMembersWithEagerRelationshipsIsNotEnabled()
        throws Exception {
        when(
            approvalGroupMemberServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalGroupMemberMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=false"))
            .andExpect(status().isOk());
        verify(approvalGroupMemberRepositoryMock, times(1)).findAll(
            any(Pageable.class)
        );
    }

    @Test
    @Transactional
    void getApprovalGroupMember() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        // Get the approvalGroupMember
        restApprovalGroupMemberMockMvc
            .perform(get(ENTITY_API_URL_ID, approvalGroupMember.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(approvalGroupMember.getId().intValue())
            )
            .andExpect(jsonPath("$.userId").value(DEFAULT_USER_ID))
            .andExpect(jsonPath("$.userName").value(DEFAULT_USER_NAME));
    }

    @Test
    @Transactional
    void getNonExistingApprovalGroupMember() throws Exception {
        // Get the approvalGroupMember
        restApprovalGroupMemberMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingApprovalGroupMember() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroupMember
        ApprovalGroupMember updatedApprovalGroupMember =
            approvalGroupMemberRepository
                .findById(approvalGroupMember.getId())
                .orElseThrow();
        // Disconnect from session so that the updates on updatedApprovalGroupMember are not directly saved in db
        em.detach(updatedApprovalGroupMember);
        updatedApprovalGroupMember
            .userId(UPDATED_USER_ID)
            .userName(UPDATED_USER_NAME);
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(updatedApprovalGroupMember);

        restApprovalGroupMemberMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalGroupMemberDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedApprovalGroupMemberToMatchAllProperties(
            updatedApprovalGroupMember
        );
    }

    @Test
    @Transactional
    void putNonExistingApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalGroupMemberDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateApprovalGroupMemberWithPatch() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroupMember using partial update
        ApprovalGroupMember partialUpdatedApprovalGroupMember =
            new ApprovalGroupMember();
        partialUpdatedApprovalGroupMember.setId(approvalGroupMember.getId());

        partialUpdatedApprovalGroupMember.userId(UPDATED_USER_ID);

        restApprovalGroupMemberMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalGroupMember.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalGroupMember)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroupMember in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalGroupMemberUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedApprovalGroupMember,
                approvalGroupMember
            ),
            getPersistedApprovalGroupMember(approvalGroupMember)
        );
    }

    @Test
    @Transactional
    void fullUpdateApprovalGroupMemberWithPatch() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroupMember using partial update
        ApprovalGroupMember partialUpdatedApprovalGroupMember =
            new ApprovalGroupMember();
        partialUpdatedApprovalGroupMember.setId(approvalGroupMember.getId());

        partialUpdatedApprovalGroupMember
            .userId(UPDATED_USER_ID)
            .userName(UPDATED_USER_NAME);

        restApprovalGroupMemberMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalGroupMember.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalGroupMember)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroupMember in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalGroupMemberUpdatableFieldsEquals(
            partialUpdatedApprovalGroupMember,
            getPersistedApprovalGroupMember(partialUpdatedApprovalGroupMember)
        );
    }

    @Test
    @Transactional
    void patchNonExistingApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, approvalGroupMemberDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamApprovalGroupMember() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroupMember.setId(longCount.incrementAndGet());

        // Create the ApprovalGroupMember
        ApprovalGroupMemberDTO approvalGroupMemberDTO =
            approvalGroupMemberMapper.toDto(approvalGroupMember);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMemberMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupMemberDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalGroupMember in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteApprovalGroupMember() throws Exception {
        // Initialize the database
        approvalGroupMemberRepository.saveAndFlush(approvalGroupMember);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the approvalGroupMember
        restApprovalGroupMemberMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, approvalGroupMember.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return approvalGroupMemberRepository.count();
    }

    protected void assertIncrementedRepositoryCount(long countBefore) {
        assertThat(countBefore + 1).isEqualTo(getRepositoryCount());
    }

    protected void assertDecrementedRepositoryCount(long countBefore) {
        assertThat(countBefore - 1).isEqualTo(getRepositoryCount());
    }

    protected void assertSameRepositoryCount(long countBefore) {
        assertThat(countBefore).isEqualTo(getRepositoryCount());
    }

    protected ApprovalGroupMember getPersistedApprovalGroupMember(
        ApprovalGroupMember approvalGroupMember
    ) {
        return approvalGroupMemberRepository
            .findById(approvalGroupMember.getId())
            .orElseThrow();
    }

    protected void assertPersistedApprovalGroupMemberToMatchAllProperties(
        ApprovalGroupMember expectedApprovalGroupMember
    ) {
        assertApprovalGroupMemberAllPropertiesEquals(
            expectedApprovalGroupMember,
            getPersistedApprovalGroupMember(expectedApprovalGroupMember)
        );
    }

    protected void assertPersistedApprovalGroupMemberToMatchUpdatableProperties(
        ApprovalGroupMember expectedApprovalGroupMember
    ) {
        assertApprovalGroupMemberAllUpdatablePropertiesEquals(
            expectedApprovalGroupMember,
            getPersistedApprovalGroupMember(expectedApprovalGroupMember)
        );
    }
}

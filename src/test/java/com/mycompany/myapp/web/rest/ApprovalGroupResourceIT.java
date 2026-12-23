package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.ApprovalGroupAsserts.*;
import static com.mycompany.myapp.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.repository.ApprovalGroupRepository;
import com.mycompany.myapp.service.dto.ApprovalGroupDTO;
import com.mycompany.myapp.service.mapper.ApprovalGroupMapper;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Random;
import java.util.concurrent.atomic.AtomicLong;
import javax.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Integration tests for the {@link ApprovalGroupResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser
class ApprovalGroupResourceIT {

    private static final String DEFAULT_NAME = "AAAAAAAAAA";
    private static final String UPDATED_NAME = "BBBBBBBBBB";

    private static final String DEFAULT_PRINT_TITLE = "AAAAAAAAAA";
    private static final String UPDATED_PRINT_TITLE = "BBBBBBBBBB";

    private static final Instant DEFAULT_CREATED_AT = Instant.ofEpochMilli(0L);
    private static final Instant UPDATED_CREATED_AT = Instant.now().truncatedTo(
        ChronoUnit.MILLIS
    );

    private static final String DEFAULT_CREATED_BY = "AAAAAAAAAA";
    private static final String UPDATED_CREATED_BY = "BBBBBBBBBB";

    private static final Instant DEFAULT_UPDATED_AT = Instant.ofEpochMilli(0L);
    private static final Instant UPDATED_UPDATED_AT = Instant.now().truncatedTo(
        ChronoUnit.MILLIS
    );

    private static final String DEFAULT_UPDATED_BY = "AAAAAAAAAA";
    private static final String UPDATED_UPDATED_BY = "BBBBBBBBBB";

    private static final String ENTITY_API_URL = "/api/approval-groups";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ApprovalGroupRepository approvalGroupRepository;

    @Autowired
    private ApprovalGroupMapper approvalGroupMapper;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restApprovalGroupMockMvc;

    private ApprovalGroup approvalGroup;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalGroup createEntity(EntityManager em) {
        ApprovalGroup approvalGroup = new ApprovalGroup()
            .name(DEFAULT_NAME)
            .printTitle(DEFAULT_PRINT_TITLE)
            .createdAt(DEFAULT_CREATED_AT)
            .createdBy(DEFAULT_CREATED_BY)
            .updatedAt(DEFAULT_UPDATED_AT)
            .updatedBy(DEFAULT_UPDATED_BY);
        return approvalGroup;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalGroup createUpdatedEntity(EntityManager em) {
        ApprovalGroup approvalGroup = new ApprovalGroup()
            .name(UPDATED_NAME)
            .printTitle(UPDATED_PRINT_TITLE)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);
        return approvalGroup;
    }

    @BeforeEach
    public void initTest() {
        approvalGroup = createEntity(em);
    }

    @Test
    @Transactional
    void createApprovalGroup() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );
        var returnedApprovalGroupDTO = om.readValue(
            restApprovalGroupMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(approvalGroupDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ApprovalGroupDTO.class
        );

        // Validate the ApprovalGroup in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedApprovalGroup = approvalGroupMapper.toEntity(
            returnedApprovalGroupDTO
        );
        assertApprovalGroupUpdatableFieldsEquals(
            returnedApprovalGroup,
            getPersistedApprovalGroup(returnedApprovalGroup)
        );
    }

    @Test
    @Transactional
    void createApprovalGroupWithExistingId() throws Exception {
        // Create the ApprovalGroup with an existing ID
        approvalGroup.setId(1L);
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restApprovalGroupMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkNameIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalGroup.setName(null);

        // Create the ApprovalGroup, which fails.
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        restApprovalGroupMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkPrintTitleIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalGroup.setPrintTitle(null);

        // Create the ApprovalGroup, which fails.
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        restApprovalGroupMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkCreatedAtIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalGroup.setCreatedAt(null);

        // Create the ApprovalGroup, which fails.
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        restApprovalGroupMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkCreatedByIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalGroup.setCreatedBy(null);

        // Create the ApprovalGroup, which fails.
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        restApprovalGroupMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllApprovalGroups() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        // Get all the approvalGroupList
        restApprovalGroupMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(approvalGroup.getId().intValue())
                )
            )
            .andExpect(jsonPath("$.[*].name").value(hasItem(DEFAULT_NAME)))
            .andExpect(
                jsonPath("$.[*].printTitle").value(hasItem(DEFAULT_PRINT_TITLE))
            )
            .andExpect(
                jsonPath("$.[*].createdAt").value(
                    hasItem(DEFAULT_CREATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].createdBy").value(hasItem(DEFAULT_CREATED_BY))
            )
            .andExpect(
                jsonPath("$.[*].updatedAt").value(
                    hasItem(DEFAULT_UPDATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].updatedBy").value(hasItem(DEFAULT_UPDATED_BY))
            );
    }

    @Test
    @Transactional
    void getApprovalGroup() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        // Get the approvalGroup
        restApprovalGroupMockMvc
            .perform(get(ENTITY_API_URL_ID, approvalGroup.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.id").value(approvalGroup.getId().intValue()))
            .andExpect(jsonPath("$.name").value(DEFAULT_NAME))
            .andExpect(jsonPath("$.printTitle").value(DEFAULT_PRINT_TITLE))
            .andExpect(
                jsonPath("$.createdAt").value(DEFAULT_CREATED_AT.toString())
            )
            .andExpect(jsonPath("$.createdBy").value(DEFAULT_CREATED_BY))
            .andExpect(
                jsonPath("$.updatedAt").value(DEFAULT_UPDATED_AT.toString())
            )
            .andExpect(jsonPath("$.updatedBy").value(DEFAULT_UPDATED_BY));
    }

    @Test
    @Transactional
    void getNonExistingApprovalGroup() throws Exception {
        // Get the approvalGroup
        restApprovalGroupMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingApprovalGroup() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroup
        ApprovalGroup updatedApprovalGroup = approvalGroupRepository
            .findById(approvalGroup.getId())
            .orElseThrow();
        // Disconnect from session so that the updates on updatedApprovalGroup are not directly saved in db
        em.detach(updatedApprovalGroup);
        updatedApprovalGroup
            .name(UPDATED_NAME)
            .printTitle(UPDATED_PRINT_TITLE)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            updatedApprovalGroup
        );

        restApprovalGroupMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalGroupDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedApprovalGroupToMatchAllProperties(updatedApprovalGroup);
    }

    @Test
    @Transactional
    void putNonExistingApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalGroupDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateApprovalGroupWithPatch() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroup using partial update
        ApprovalGroup partialUpdatedApprovalGroup = new ApprovalGroup();
        partialUpdatedApprovalGroup.setId(approvalGroup.getId());

        partialUpdatedApprovalGroup
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);

        restApprovalGroupMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, partialUpdatedApprovalGroup.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(partialUpdatedApprovalGroup))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroup in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalGroupUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedApprovalGroup,
                approvalGroup
            ),
            getPersistedApprovalGroup(approvalGroup)
        );
    }

    @Test
    @Transactional
    void fullUpdateApprovalGroupWithPatch() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalGroup using partial update
        ApprovalGroup partialUpdatedApprovalGroup = new ApprovalGroup();
        partialUpdatedApprovalGroup.setId(approvalGroup.getId());

        partialUpdatedApprovalGroup
            .name(UPDATED_NAME)
            .printTitle(UPDATED_PRINT_TITLE)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);

        restApprovalGroupMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, partialUpdatedApprovalGroup.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(partialUpdatedApprovalGroup))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalGroup in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalGroupUpdatableFieldsEquals(
            partialUpdatedApprovalGroup,
            getPersistedApprovalGroup(partialUpdatedApprovalGroup)
        );
    }

    @Test
    @Transactional
    void patchNonExistingApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, approvalGroupDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamApprovalGroup() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalGroup.setId(longCount.incrementAndGet());

        // Create the ApprovalGroup
        ApprovalGroupDTO approvalGroupDTO = approvalGroupMapper.toDto(
            approvalGroup
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalGroupMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalGroupDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalGroup in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteApprovalGroup() throws Exception {
        // Initialize the database
        approvalGroupRepository.saveAndFlush(approvalGroup);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the approvalGroup
        restApprovalGroupMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, approvalGroup.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return approvalGroupRepository.count();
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

    protected ApprovalGroup getPersistedApprovalGroup(
        ApprovalGroup approvalGroup
    ) {
        return approvalGroupRepository
            .findById(approvalGroup.getId())
            .orElseThrow();
    }

    protected void assertPersistedApprovalGroupToMatchAllProperties(
        ApprovalGroup expectedApprovalGroup
    ) {
        assertApprovalGroupAllPropertiesEquals(
            expectedApprovalGroup,
            getPersistedApprovalGroup(expectedApprovalGroup)
        );
    }

    protected void assertPersistedApprovalGroupToMatchUpdatableProperties(
        ApprovalGroup expectedApprovalGroup
    ) {
        assertApprovalGroupAllUpdatablePropertiesEquals(
            expectedApprovalGroup,
            getPersistedApprovalGroup(expectedApprovalGroup)
        );
    }
}

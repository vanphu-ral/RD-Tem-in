package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.ApprovalScenarioAsserts.*;
import static com.mycompany.myapp.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.domain.enumeration.ApprovalScenarioStatus;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.service.dto.ApprovalScenarioDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioMapper;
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
 * Integration tests for the {@link ApprovalScenarioResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser
class ApprovalScenarioResourceIT {

    private static final String DEFAULT_NAME = "AAAAAAAAAA";
    private static final String UPDATED_NAME = "BBBBBBBBBB";

    private static final ApprovalScenarioStatus DEFAULT_STATUS =
        ApprovalScenarioStatus.ACTIVE;
    private static final ApprovalScenarioStatus UPDATED_STATUS =
        ApprovalScenarioStatus.INACTIVE;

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

    private static final String ENTITY_API_URL = "/api/approval-scenarios";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ApprovalScenarioRepository approvalScenarioRepository;

    @Autowired
    private ApprovalScenarioMapper approvalScenarioMapper;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restApprovalScenarioMockMvc;

    private ApprovalScenario approvalScenario;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenario createEntity(EntityManager em) {
        ApprovalScenario approvalScenario = new ApprovalScenario()
            .name(DEFAULT_NAME)
            .status(DEFAULT_STATUS)
            .createdAt(DEFAULT_CREATED_AT)
            .createdBy(DEFAULT_CREATED_BY)
            .updatedAt(DEFAULT_UPDATED_AT)
            .updatedBy(DEFAULT_UPDATED_BY);
        return approvalScenario;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenario createUpdatedEntity(EntityManager em) {
        ApprovalScenario approvalScenario = new ApprovalScenario()
            .name(UPDATED_NAME)
            .status(UPDATED_STATUS)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);
        return approvalScenario;
    }

    @BeforeEach
    public void initTest() {
        approvalScenario = createEntity(em);
    }

    @Test
    @Transactional
    void createApprovalScenario() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );
        var returnedApprovalScenarioDTO = om.readValue(
            restApprovalScenarioMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(approvalScenarioDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ApprovalScenarioDTO.class
        );

        // Validate the ApprovalScenario in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedApprovalScenario = approvalScenarioMapper.toEntity(
            returnedApprovalScenarioDTO
        );
        assertApprovalScenarioUpdatableFieldsEquals(
            returnedApprovalScenario,
            getPersistedApprovalScenario(returnedApprovalScenario)
        );
    }

    @Test
    @Transactional
    void createApprovalScenarioWithExistingId() throws Exception {
        // Create the ApprovalScenario with an existing ID
        approvalScenario.setId(1L);
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restApprovalScenarioMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkNameIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenario.setName(null);

        // Create the ApprovalScenario, which fails.
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        restApprovalScenarioMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkStatusIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenario.setStatus(null);

        // Create the ApprovalScenario, which fails.
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        restApprovalScenarioMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkCreatedAtIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenario.setCreatedAt(null);

        // Create the ApprovalScenario, which fails.
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        restApprovalScenarioMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkCreatedByIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenario.setCreatedBy(null);

        // Create the ApprovalScenario, which fails.
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        restApprovalScenarioMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllApprovalScenarios() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        // Get all the approvalScenarioList
        restApprovalScenarioMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(approvalScenario.getId().intValue())
                )
            )
            .andExpect(jsonPath("$.[*].name").value(hasItem(DEFAULT_NAME)))
            .andExpect(
                jsonPath("$.[*].status").value(
                    hasItem(DEFAULT_STATUS.toString())
                )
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
    void getApprovalScenario() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        // Get the approvalScenario
        restApprovalScenarioMockMvc
            .perform(get(ENTITY_API_URL_ID, approvalScenario.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(approvalScenario.getId().intValue())
            )
            .andExpect(jsonPath("$.name").value(DEFAULT_NAME))
            .andExpect(jsonPath("$.status").value(DEFAULT_STATUS.toString()))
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
    void getNonExistingApprovalScenario() throws Exception {
        // Get the approvalScenario
        restApprovalScenarioMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingApprovalScenario() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenario
        ApprovalScenario updatedApprovalScenario = approvalScenarioRepository
            .findById(approvalScenario.getId())
            .orElseThrow();
        // Disconnect from session so that the updates on updatedApprovalScenario are not directly saved in db
        em.detach(updatedApprovalScenario);
        updatedApprovalScenario
            .name(UPDATED_NAME)
            .status(UPDATED_STATUS)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            updatedApprovalScenario
        );

        restApprovalScenarioMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedApprovalScenarioToMatchAllProperties(
            updatedApprovalScenario
        );
    }

    @Test
    @Transactional
    void putNonExistingApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateApprovalScenarioWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenario using partial update
        ApprovalScenario partialUpdatedApprovalScenario =
            new ApprovalScenario();
        partialUpdatedApprovalScenario.setId(approvalScenario.getId());

        partialUpdatedApprovalScenario
            .status(UPDATED_STATUS)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);

        restApprovalScenarioMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, partialUpdatedApprovalScenario.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenario)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenario in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedApprovalScenario,
                approvalScenario
            ),
            getPersistedApprovalScenario(approvalScenario)
        );
    }

    @Test
    @Transactional
    void fullUpdateApprovalScenarioWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenario using partial update
        ApprovalScenario partialUpdatedApprovalScenario =
            new ApprovalScenario();
        partialUpdatedApprovalScenario.setId(approvalScenario.getId());

        partialUpdatedApprovalScenario
            .name(UPDATED_NAME)
            .status(UPDATED_STATUS)
            .createdAt(UPDATED_CREATED_AT)
            .createdBy(UPDATED_CREATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);

        restApprovalScenarioMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, partialUpdatedApprovalScenario.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenario)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenario in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioUpdatableFieldsEquals(
            partialUpdatedApprovalScenario,
            getPersistedApprovalScenario(partialUpdatedApprovalScenario)
        );
    }

    @Test
    @Transactional
    void patchNonExistingApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, approvalScenarioDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamApprovalScenario() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenario.setId(longCount.incrementAndGet());

        // Create the ApprovalScenario
        ApprovalScenarioDTO approvalScenarioDTO = approvalScenarioMapper.toDto(
            approvalScenario
        );

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenario in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteApprovalScenario() throws Exception {
        // Initialize the database
        approvalScenarioRepository.saveAndFlush(approvalScenario);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the approvalScenario
        restApprovalScenarioMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, approvalScenario.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return approvalScenarioRepository.count();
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

    protected ApprovalScenario getPersistedApprovalScenario(
        ApprovalScenario approvalScenario
    ) {
        return approvalScenarioRepository
            .findById(approvalScenario.getId())
            .orElseThrow();
    }

    protected void assertPersistedApprovalScenarioToMatchAllProperties(
        ApprovalScenario expectedApprovalScenario
    ) {
        assertApprovalScenarioAllPropertiesEquals(
            expectedApprovalScenario,
            getPersistedApprovalScenario(expectedApprovalScenario)
        );
    }

    protected void assertPersistedApprovalScenarioToMatchUpdatableProperties(
        ApprovalScenario expectedApprovalScenario
    ) {
        assertApprovalScenarioAllUpdatablePropertiesEquals(
            expectedApprovalScenario,
            getPersistedApprovalScenario(expectedApprovalScenario)
        );
    }
}

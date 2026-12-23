package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.ApprovalScenarioStepAsserts.*;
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
import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.domain.ApprovalScenarioStep;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.service.ApprovalScenarioStepService;
import com.mycompany.myapp.service.dto.ApprovalScenarioStepDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioStepMapper;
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
 * Integration tests for the {@link ApprovalScenarioStepResource} REST controller.
 */
@IntegrationTest
@ExtendWith(MockitoExtension.class)
@AutoConfigureMockMvc
@WithMockUser
class ApprovalScenarioStepResourceIT {

    private static final Integer DEFAULT_STEP_ORDER = 1;
    private static final Integer UPDATED_STEP_ORDER = 2;

    private static final String ENTITY_API_URL = "/api/approval-scenario-steps";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ApprovalScenarioStepRepository approvalScenarioStepRepository;

    @Mock
    private ApprovalScenarioStepRepository approvalScenarioStepRepositoryMock;

    @Autowired
    private ApprovalScenarioStepMapper approvalScenarioStepMapper;

    @Mock
    private ApprovalScenarioStepService approvalScenarioStepServiceMock;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restApprovalScenarioStepMockMvc;

    private ApprovalScenarioStep approvalScenarioStep;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenarioStep createEntity(EntityManager em) {
        ApprovalScenarioStep approvalScenarioStep =
            new ApprovalScenarioStep().stepOrder(DEFAULT_STEP_ORDER);
        // Add required entity
        ApprovalGroup approvalGroup;
        if (TestUtil.findAll(em, ApprovalGroup.class).isEmpty()) {
            approvalGroup = ApprovalGroupResourceIT.createEntity(em);
            em.persist(approvalGroup);
            em.flush();
        } else {
            approvalGroup = TestUtil.findAll(em, ApprovalGroup.class).get(0);
        }
        approvalScenarioStep.setApprovalGroup(approvalGroup);
        // Add required entity
        ApprovalScenarioArea approvalScenarioArea;
        if (TestUtil.findAll(em, ApprovalScenarioArea.class).isEmpty()) {
            approvalScenarioArea = ApprovalScenarioAreaResourceIT.createEntity(
                em
            );
            em.persist(approvalScenarioArea);
            em.flush();
        } else {
            approvalScenarioArea = TestUtil.findAll(
                em,
                ApprovalScenarioArea.class
            ).get(0);
        }
        approvalScenarioStep.setApprovalScenarioArea(approvalScenarioArea);
        return approvalScenarioStep;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenarioStep createUpdatedEntity(EntityManager em) {
        ApprovalScenarioStep approvalScenarioStep =
            new ApprovalScenarioStep().stepOrder(UPDATED_STEP_ORDER);
        // Add required entity
        ApprovalGroup approvalGroup;
        if (TestUtil.findAll(em, ApprovalGroup.class).isEmpty()) {
            approvalGroup = ApprovalGroupResourceIT.createUpdatedEntity(em);
            em.persist(approvalGroup);
            em.flush();
        } else {
            approvalGroup = TestUtil.findAll(em, ApprovalGroup.class).get(0);
        }
        approvalScenarioStep.setApprovalGroup(approvalGroup);
        // Add required entity
        ApprovalScenarioArea approvalScenarioArea;
        if (TestUtil.findAll(em, ApprovalScenarioArea.class).isEmpty()) {
            approvalScenarioArea =
                ApprovalScenarioAreaResourceIT.createUpdatedEntity(em);
            em.persist(approvalScenarioArea);
            em.flush();
        } else {
            approvalScenarioArea = TestUtil.findAll(
                em,
                ApprovalScenarioArea.class
            ).get(0);
        }
        approvalScenarioStep.setApprovalScenarioArea(approvalScenarioArea);
        return approvalScenarioStep;
    }

    @BeforeEach
    public void initTest() {
        approvalScenarioStep = createEntity(em);
    }

    @Test
    @Transactional
    void createApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);
        var returnedApprovalScenarioStepDTO = om.readValue(
            restApprovalScenarioStepMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(approvalScenarioStepDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ApprovalScenarioStepDTO.class
        );

        // Validate the ApprovalScenarioStep in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedApprovalScenarioStep = approvalScenarioStepMapper.toEntity(
            returnedApprovalScenarioStepDTO
        );
        assertApprovalScenarioStepUpdatableFieldsEquals(
            returnedApprovalScenarioStep,
            getPersistedApprovalScenarioStep(returnedApprovalScenarioStep)
        );
    }

    @Test
    @Transactional
    void createApprovalScenarioStepWithExistingId() throws Exception {
        // Create the ApprovalScenarioStep with an existing ID
        approvalScenarioStep.setId(1L);
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restApprovalScenarioStepMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkStepOrderIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenarioStep.setStepOrder(null);

        // Create the ApprovalScenarioStep, which fails.
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        restApprovalScenarioStepMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllApprovalScenarioSteps() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        // Get all the approvalScenarioStepList
        restApprovalScenarioStepMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(approvalScenarioStep.getId().intValue())
                )
            )
            .andExpect(
                jsonPath("$.[*].stepOrder").value(hasItem(DEFAULT_STEP_ORDER))
            );
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalScenarioStepsWithEagerRelationshipsIsEnabled()
        throws Exception {
        when(
            approvalScenarioStepServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalScenarioStepMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=true"))
            .andExpect(status().isOk());

        verify(
            approvalScenarioStepServiceMock,
            times(1)
        ).findAllWithEagerRelationships(any());
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalScenarioStepsWithEagerRelationshipsIsNotEnabled()
        throws Exception {
        when(
            approvalScenarioStepServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalScenarioStepMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=false"))
            .andExpect(status().isOk());
        verify(approvalScenarioStepRepositoryMock, times(1)).findAll(
            any(Pageable.class)
        );
    }

    @Test
    @Transactional
    void getApprovalScenarioStep() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        // Get the approvalScenarioStep
        restApprovalScenarioStepMockMvc
            .perform(get(ENTITY_API_URL_ID, approvalScenarioStep.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(approvalScenarioStep.getId().intValue())
            )
            .andExpect(jsonPath("$.stepOrder").value(DEFAULT_STEP_ORDER));
    }

    @Test
    @Transactional
    void getNonExistingApprovalScenarioStep() throws Exception {
        // Get the approvalScenarioStep
        restApprovalScenarioStepMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingApprovalScenarioStep() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioStep
        ApprovalScenarioStep updatedApprovalScenarioStep =
            approvalScenarioStepRepository
                .findById(approvalScenarioStep.getId())
                .orElseThrow();
        // Disconnect from session so that the updates on updatedApprovalScenarioStep are not directly saved in db
        em.detach(updatedApprovalScenarioStep);
        updatedApprovalScenarioStep.stepOrder(UPDATED_STEP_ORDER);
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(updatedApprovalScenarioStep);

        restApprovalScenarioStepMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioStepDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedApprovalScenarioStepToMatchAllProperties(
            updatedApprovalScenarioStep
        );
    }

    @Test
    @Transactional
    void putNonExistingApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioStepDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateApprovalScenarioStepWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioStep using partial update
        ApprovalScenarioStep partialUpdatedApprovalScenarioStep =
            new ApprovalScenarioStep();
        partialUpdatedApprovalScenarioStep.setId(approvalScenarioStep.getId());

        restApprovalScenarioStepMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalScenarioStep.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenarioStep)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioStep in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioStepUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedApprovalScenarioStep,
                approvalScenarioStep
            ),
            getPersistedApprovalScenarioStep(approvalScenarioStep)
        );
    }

    @Test
    @Transactional
    void fullUpdateApprovalScenarioStepWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioStep using partial update
        ApprovalScenarioStep partialUpdatedApprovalScenarioStep =
            new ApprovalScenarioStep();
        partialUpdatedApprovalScenarioStep.setId(approvalScenarioStep.getId());

        partialUpdatedApprovalScenarioStep.stepOrder(UPDATED_STEP_ORDER);

        restApprovalScenarioStepMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalScenarioStep.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenarioStep)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioStep in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioStepUpdatableFieldsEquals(
            partialUpdatedApprovalScenarioStep,
            getPersistedApprovalScenarioStep(partialUpdatedApprovalScenarioStep)
        );
    }

    @Test
    @Transactional
    void patchNonExistingApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, approvalScenarioStepDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamApprovalScenarioStep() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioStep.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioStep
        ApprovalScenarioStepDTO approvalScenarioStepDTO =
            approvalScenarioStepMapper.toDto(approvalScenarioStep);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioStepMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioStepDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenarioStep in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteApprovalScenarioStep() throws Exception {
        // Initialize the database
        approvalScenarioStepRepository.saveAndFlush(approvalScenarioStep);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the approvalScenarioStep
        restApprovalScenarioStepMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, approvalScenarioStep.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return approvalScenarioStepRepository.count();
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

    protected ApprovalScenarioStep getPersistedApprovalScenarioStep(
        ApprovalScenarioStep approvalScenarioStep
    ) {
        return approvalScenarioStepRepository
            .findById(approvalScenarioStep.getId())
            .orElseThrow();
    }

    protected void assertPersistedApprovalScenarioStepToMatchAllProperties(
        ApprovalScenarioStep expectedApprovalScenarioStep
    ) {
        assertApprovalScenarioStepAllPropertiesEquals(
            expectedApprovalScenarioStep,
            getPersistedApprovalScenarioStep(expectedApprovalScenarioStep)
        );
    }

    protected void assertPersistedApprovalScenarioStepToMatchUpdatableProperties(
        ApprovalScenarioStep expectedApprovalScenarioStep
    ) {
        assertApprovalScenarioStepAllUpdatablePropertiesEquals(
            expectedApprovalScenarioStep,
            getPersistedApprovalScenarioStep(expectedApprovalScenarioStep)
        );
    }
}

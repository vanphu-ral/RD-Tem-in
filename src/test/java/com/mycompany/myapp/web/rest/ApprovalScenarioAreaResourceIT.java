package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.ApprovalScenarioAreaAsserts.*;
import static com.mycompany.myapp.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.service.ApprovalScenarioAreaService;
import com.mycompany.myapp.service.dto.ApprovalScenarioAreaDTO;
import com.mycompany.myapp.service.mapper.ApprovalScenarioAreaMapper;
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
 * Integration tests for the {@link ApprovalScenarioAreaResource} REST controller.
 */
@IntegrationTest
@ExtendWith(MockitoExtension.class)
@AutoConfigureMockMvc
@WithMockUser
class ApprovalScenarioAreaResourceIT {

    private static final Long DEFAULT_AREA_ID = 1L;
    private static final Long UPDATED_AREA_ID = 2L;

    private static final String ENTITY_API_URL = "/api/approval-scenario-areas";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ApprovalScenarioAreaRepository approvalScenarioAreaRepository;

    @Mock
    private ApprovalScenarioAreaRepository approvalScenarioAreaRepositoryMock;

    @Autowired
    private ApprovalScenarioAreaMapper approvalScenarioAreaMapper;

    @Mock
    private ApprovalScenarioAreaService approvalScenarioAreaServiceMock;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restApprovalScenarioAreaMockMvc;

    private ApprovalScenarioArea approvalScenarioArea;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenarioArea createEntity(EntityManager em) {
        ApprovalScenarioArea approvalScenarioArea =
            new ApprovalScenarioArea().areaId(DEFAULT_AREA_ID);
        // Add required entity
        ApprovalScenario approvalScenario;
        if (TestUtil.findAll(em, ApprovalScenario.class).isEmpty()) {
            approvalScenario = ApprovalScenarioResourceIT.createEntity(em);
            em.persist(approvalScenario);
            em.flush();
        } else {
            approvalScenario = TestUtil.findAll(em, ApprovalScenario.class).get(
                0
            );
        }
        approvalScenarioArea.setApprovalScenario(approvalScenario);
        return approvalScenarioArea;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static ApprovalScenarioArea createUpdatedEntity(EntityManager em) {
        ApprovalScenarioArea approvalScenarioArea =
            new ApprovalScenarioArea().areaId(UPDATED_AREA_ID);
        // Add required entity
        ApprovalScenario approvalScenario;
        if (TestUtil.findAll(em, ApprovalScenario.class).isEmpty()) {
            approvalScenario = ApprovalScenarioResourceIT.createUpdatedEntity(
                em
            );
            em.persist(approvalScenario);
            em.flush();
        } else {
            approvalScenario = TestUtil.findAll(em, ApprovalScenario.class).get(
                0
            );
        }
        approvalScenarioArea.setApprovalScenario(approvalScenario);
        return approvalScenarioArea;
    }

    @BeforeEach
    public void initTest() {
        approvalScenarioArea = createEntity(em);
    }

    @Test
    @Transactional
    void createApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);
        var returnedApprovalScenarioAreaDTO = om.readValue(
            restApprovalScenarioAreaMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ApprovalScenarioAreaDTO.class
        );

        // Validate the ApprovalScenarioArea in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedApprovalScenarioArea = approvalScenarioAreaMapper.toEntity(
            returnedApprovalScenarioAreaDTO
        );
        assertApprovalScenarioAreaUpdatableFieldsEquals(
            returnedApprovalScenarioArea,
            getPersistedApprovalScenarioArea(returnedApprovalScenarioArea)
        );
    }

    @Test
    @Transactional
    void createApprovalScenarioAreaWithExistingId() throws Exception {
        // Create the ApprovalScenarioArea with an existing ID
        approvalScenarioArea.setId(1L);
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restApprovalScenarioAreaMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkAreaIdIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        approvalScenarioArea.setAreaId(null);

        // Create the ApprovalScenarioArea, which fails.
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        restApprovalScenarioAreaMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllApprovalScenarioAreas() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        // Get all the approvalScenarioAreaList
        restApprovalScenarioAreaMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(approvalScenarioArea.getId().intValue())
                )
            )
            .andExpect(
                jsonPath("$.[*].areaId").value(
                    hasItem(DEFAULT_AREA_ID.intValue())
                )
            );
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalScenarioAreasWithEagerRelationshipsIsEnabled()
        throws Exception {
        when(
            approvalScenarioAreaServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalScenarioAreaMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=true"))
            .andExpect(status().isOk());

        verify(
            approvalScenarioAreaServiceMock,
            times(1)
        ).findAllWithEagerRelationships(any());
    }

    @SuppressWarnings({ "unchecked" })
    void getAllApprovalScenarioAreasWithEagerRelationshipsIsNotEnabled()
        throws Exception {
        when(
            approvalScenarioAreaServiceMock.findAllWithEagerRelationships(any())
        ).thenReturn(new PageImpl(new ArrayList<>()));

        restApprovalScenarioAreaMockMvc
            .perform(get(ENTITY_API_URL + "?eagerload=false"))
            .andExpect(status().isOk());
        verify(approvalScenarioAreaRepositoryMock, times(1)).findAll(
            any(Pageable.class)
        );
    }

    @Test
    @Transactional
    void getApprovalScenarioArea() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        // Get the approvalScenarioArea
        restApprovalScenarioAreaMockMvc
            .perform(get(ENTITY_API_URL_ID, approvalScenarioArea.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(approvalScenarioArea.getId().intValue())
            )
            .andExpect(jsonPath("$.areaId").value(DEFAULT_AREA_ID.intValue()));
    }

    @Test
    @Transactional
    void getNonExistingApprovalScenarioArea() throws Exception {
        // Get the approvalScenarioArea
        restApprovalScenarioAreaMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingApprovalScenarioArea() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioArea
        ApprovalScenarioArea updatedApprovalScenarioArea =
            approvalScenarioAreaRepository
                .findById(approvalScenarioArea.getId())
                .orElseThrow();
        // Disconnect from session so that the updates on updatedApprovalScenarioArea are not directly saved in db
        em.detach(updatedApprovalScenarioArea);
        updatedApprovalScenarioArea.areaId(UPDATED_AREA_ID);
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(updatedApprovalScenarioArea);

        restApprovalScenarioAreaMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioAreaDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedApprovalScenarioAreaToMatchAllProperties(
            updatedApprovalScenarioArea
        );
    }

    @Test
    @Transactional
    void putNonExistingApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                put(ENTITY_API_URL_ID, approvalScenarioAreaDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateApprovalScenarioAreaWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioArea using partial update
        ApprovalScenarioArea partialUpdatedApprovalScenarioArea =
            new ApprovalScenarioArea();
        partialUpdatedApprovalScenarioArea.setId(approvalScenarioArea.getId());

        partialUpdatedApprovalScenarioArea.areaId(UPDATED_AREA_ID);

        restApprovalScenarioAreaMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalScenarioArea.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenarioArea)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioArea in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioAreaUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedApprovalScenarioArea,
                approvalScenarioArea
            ),
            getPersistedApprovalScenarioArea(approvalScenarioArea)
        );
    }

    @Test
    @Transactional
    void fullUpdateApprovalScenarioAreaWithPatch() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the approvalScenarioArea using partial update
        ApprovalScenarioArea partialUpdatedApprovalScenarioArea =
            new ApprovalScenarioArea();
        partialUpdatedApprovalScenarioArea.setId(approvalScenarioArea.getId());

        partialUpdatedApprovalScenarioArea.areaId(UPDATED_AREA_ID);

        restApprovalScenarioAreaMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedApprovalScenarioArea.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedApprovalScenarioArea)
                    )
            )
            .andExpect(status().isOk());

        // Validate the ApprovalScenarioArea in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertApprovalScenarioAreaUpdatableFieldsEquals(
            partialUpdatedApprovalScenarioArea,
            getPersistedApprovalScenarioArea(partialUpdatedApprovalScenarioArea)
        );
    }

    @Test
    @Transactional
    void patchNonExistingApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, approvalScenarioAreaDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamApprovalScenarioArea() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        approvalScenarioArea.setId(longCount.incrementAndGet());

        // Create the ApprovalScenarioArea
        ApprovalScenarioAreaDTO approvalScenarioAreaDTO =
            approvalScenarioAreaMapper.toDto(approvalScenarioArea);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restApprovalScenarioAreaMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(approvalScenarioAreaDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the ApprovalScenarioArea in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteApprovalScenarioArea() throws Exception {
        // Initialize the database
        approvalScenarioAreaRepository.saveAndFlush(approvalScenarioArea);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the approvalScenarioArea
        restApprovalScenarioAreaMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, approvalScenarioArea.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return approvalScenarioAreaRepository.count();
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

    protected ApprovalScenarioArea getPersistedApprovalScenarioArea(
        ApprovalScenarioArea approvalScenarioArea
    ) {
        return approvalScenarioAreaRepository
            .findById(approvalScenarioArea.getId())
            .orElseThrow();
    }

    protected void assertPersistedApprovalScenarioAreaToMatchAllProperties(
        ApprovalScenarioArea expectedApprovalScenarioArea
    ) {
        assertApprovalScenarioAreaAllPropertiesEquals(
            expectedApprovalScenarioArea,
            getPersistedApprovalScenarioArea(expectedApprovalScenarioArea)
        );
    }

    protected void assertPersistedApprovalScenarioAreaToMatchUpdatableProperties(
        ApprovalScenarioArea expectedApprovalScenarioArea
    ) {
        assertApprovalScenarioAreaAllUpdatablePropertiesEquals(
            expectedApprovalScenarioArea,
            getPersistedApprovalScenarioArea(expectedApprovalScenarioArea)
        );
    }
}

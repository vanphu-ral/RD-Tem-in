package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.MaterialRequisitionItemAsserts.*;
import static com.mycompany.myapp.web.rest.TestUtil.createUpdateProxyForBean;
import static com.mycompany.myapp.web.rest.TestUtil.sameNumber;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.domain.MaterialRequisition;
import com.mycompany.myapp.domain.MaterialRequisitionItem;
import com.mycompany.myapp.repository.MaterialRequisitionItemRepository;
import com.mycompany.myapp.service.dto.MaterialRequisitionItemDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionItemMapper;
import java.math.BigDecimal;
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
 * Integration tests for the {@link MaterialRequisitionItemResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser
class MaterialRequisitionItemResourceIT {

    private static final String DEFAULT_ITEM_CODE = "AAAAAAAAAA";
    private static final String UPDATED_ITEM_CODE = "BBBBBBBBBB";

    private static final String DEFAULT_ITEM_NAME = "AAAAAAAAAA";
    private static final String UPDATED_ITEM_NAME = "BBBBBBBBBB";

    private static final String DEFAULT_PART_NUMBER = "AAAAAAAAAA";
    private static final String UPDATED_PART_NUMBER = "BBBBBBBBBB";

    private static final String DEFAULT_UOM = "AAAAAAAAAA";
    private static final String UPDATED_UOM = "BBBBBBBBBB";

    private static final BigDecimal DEFAULT_QUANTITY = new BigDecimal(1);
    private static final BigDecimal UPDATED_QUANTITY = new BigDecimal(2);

    private static final String ENTITY_API_URL =
        "/api/material-requisition-items";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private MaterialRequisitionItemRepository materialRequisitionItemRepository;

    @Autowired
    private MaterialRequisitionItemMapper materialRequisitionItemMapper;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restMaterialRequisitionItemMockMvc;

    private MaterialRequisitionItem materialRequisitionItem;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static MaterialRequisitionItem createEntity(EntityManager em) {
        MaterialRequisitionItem materialRequisitionItem =
            new MaterialRequisitionItem()
                .itemCode(DEFAULT_ITEM_CODE)
                .itemName(DEFAULT_ITEM_NAME)
                .partNumber(DEFAULT_PART_NUMBER)
                .uom(DEFAULT_UOM)
                .quantity(DEFAULT_QUANTITY);
        // Add required entity
        MaterialRequisition materialRequisition;
        if (TestUtil.findAll(em, MaterialRequisition.class).isEmpty()) {
            materialRequisition = MaterialRequisitionResourceIT.createEntity(
                em
            );
            em.persist(materialRequisition);
            em.flush();
        } else {
            materialRequisition = TestUtil.findAll(
                em,
                MaterialRequisition.class
            ).get(0);
        }
        materialRequisitionItem.setMaterialRequisition(materialRequisition);
        return materialRequisitionItem;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static MaterialRequisitionItem createUpdatedEntity(
        EntityManager em
    ) {
        MaterialRequisitionItem materialRequisitionItem =
            new MaterialRequisitionItem()
                .itemCode(UPDATED_ITEM_CODE)
                .itemName(UPDATED_ITEM_NAME)
                .partNumber(UPDATED_PART_NUMBER)
                .uom(UPDATED_UOM)
                .quantity(UPDATED_QUANTITY);
        // Add required entity
        MaterialRequisition materialRequisition;
        if (TestUtil.findAll(em, MaterialRequisition.class).isEmpty()) {
            materialRequisition =
                MaterialRequisitionResourceIT.createUpdatedEntity(em);
            em.persist(materialRequisition);
            em.flush();
        } else {
            materialRequisition = TestUtil.findAll(
                em,
                MaterialRequisition.class
            ).get(0);
        }
        materialRequisitionItem.setMaterialRequisition(materialRequisition);
        return materialRequisitionItem;
    }

    @BeforeEach
    public void initTest() {
        materialRequisitionItem = createEntity(em);
    }

    @Test
    @Transactional
    void createMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);
        var returnedMaterialRequisitionItemDTO = om.readValue(
            restMaterialRequisitionItemMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(
                            om.writeValueAsBytes(materialRequisitionItemDTO)
                        )
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            MaterialRequisitionItemDTO.class
        );

        // Validate the MaterialRequisitionItem in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedMaterialRequisitionItem =
            materialRequisitionItemMapper.toEntity(
                returnedMaterialRequisitionItemDTO
            );
        assertMaterialRequisitionItemUpdatableFieldsEquals(
            returnedMaterialRequisitionItem,
            getPersistedMaterialRequisitionItem(returnedMaterialRequisitionItem)
        );
    }

    @Test
    @Transactional
    void createMaterialRequisitionItemWithExistingId() throws Exception {
        // Create the MaterialRequisitionItem with an existing ID
        materialRequisitionItem.setId(1L);
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restMaterialRequisitionItemMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void checkItemCodeIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        materialRequisitionItem.setItemCode(null);

        // Create the MaterialRequisitionItem, which fails.
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        restMaterialRequisitionItemMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void checkQuantityIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        materialRequisitionItem.setQuantity(null);

        // Create the MaterialRequisitionItem, which fails.
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        restMaterialRequisitionItemMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionItems() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        // Get all the materialRequisitionItemList
        restMaterialRequisitionItemMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(materialRequisitionItem.getId().intValue())
                )
            )
            .andExpect(
                jsonPath("$.[*].itemCode").value(hasItem(DEFAULT_ITEM_CODE))
            )
            .andExpect(
                jsonPath("$.[*].itemName").value(hasItem(DEFAULT_ITEM_NAME))
            )
            .andExpect(
                jsonPath("$.[*].partNumber").value(hasItem(DEFAULT_PART_NUMBER))
            )
            .andExpect(jsonPath("$.[*].uom").value(hasItem(DEFAULT_UOM)))
            .andExpect(
                jsonPath("$.[*].quantity").value(
                    hasItem(sameNumber(DEFAULT_QUANTITY))
                )
            );
    }

    @Test
    @Transactional
    void getMaterialRequisitionItem() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        // Get the materialRequisitionItem
        restMaterialRequisitionItemMockMvc
            .perform(get(ENTITY_API_URL_ID, materialRequisitionItem.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(
                    materialRequisitionItem.getId().intValue()
                )
            )
            .andExpect(jsonPath("$.itemCode").value(DEFAULT_ITEM_CODE))
            .andExpect(jsonPath("$.itemName").value(DEFAULT_ITEM_NAME))
            .andExpect(jsonPath("$.partNumber").value(DEFAULT_PART_NUMBER))
            .andExpect(jsonPath("$.uom").value(DEFAULT_UOM))
            .andExpect(
                jsonPath("$.quantity").value(sameNumber(DEFAULT_QUANTITY))
            );
    }

    @Test
    @Transactional
    void getNonExistingMaterialRequisitionItem() throws Exception {
        // Get the materialRequisitionItem
        restMaterialRequisitionItemMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingMaterialRequisitionItem() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisitionItem
        MaterialRequisitionItem updatedMaterialRequisitionItem =
            materialRequisitionItemRepository
                .findById(materialRequisitionItem.getId())
                .orElseThrow();
        // Disconnect from session so that the updates on updatedMaterialRequisitionItem are not directly saved in db
        em.detach(updatedMaterialRequisitionItem);
        updatedMaterialRequisitionItem
            .itemCode(UPDATED_ITEM_CODE)
            .itemName(UPDATED_ITEM_NAME)
            .partNumber(UPDATED_PART_NUMBER)
            .uom(UPDATED_UOM)
            .quantity(UPDATED_QUANTITY);
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(updatedMaterialRequisitionItem);

        restMaterialRequisitionItemMockMvc
            .perform(
                put(ENTITY_API_URL_ID, materialRequisitionItemDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedMaterialRequisitionItemToMatchAllProperties(
            updatedMaterialRequisitionItem
        );
    }

    @Test
    @Transactional
    void putNonExistingMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                put(ENTITY_API_URL_ID, materialRequisitionItemDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateMaterialRequisitionItemWithPatch() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisitionItem using partial update
        MaterialRequisitionItem partialUpdatedMaterialRequisitionItem =
            new MaterialRequisitionItem();
        partialUpdatedMaterialRequisitionItem.setId(
            materialRequisitionItem.getId()
        );

        partialUpdatedMaterialRequisitionItem.itemCode(UPDATED_ITEM_CODE);

        restMaterialRequisitionItemMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedMaterialRequisitionItem.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(
                            partialUpdatedMaterialRequisitionItem
                        )
                    )
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisitionItem in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertMaterialRequisitionItemUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedMaterialRequisitionItem,
                materialRequisitionItem
            ),
            getPersistedMaterialRequisitionItem(materialRequisitionItem)
        );
    }

    @Test
    @Transactional
    void fullUpdateMaterialRequisitionItemWithPatch() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisitionItem using partial update
        MaterialRequisitionItem partialUpdatedMaterialRequisitionItem =
            new MaterialRequisitionItem();
        partialUpdatedMaterialRequisitionItem.setId(
            materialRequisitionItem.getId()
        );

        partialUpdatedMaterialRequisitionItem
            .itemCode(UPDATED_ITEM_CODE)
            .itemName(UPDATED_ITEM_NAME)
            .partNumber(UPDATED_PART_NUMBER)
            .uom(UPDATED_UOM)
            .quantity(UPDATED_QUANTITY);

        restMaterialRequisitionItemMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedMaterialRequisitionItem.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(
                            partialUpdatedMaterialRequisitionItem
                        )
                    )
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisitionItem in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertMaterialRequisitionItemUpdatableFieldsEquals(
            partialUpdatedMaterialRequisitionItem,
            getPersistedMaterialRequisitionItem(
                partialUpdatedMaterialRequisitionItem
            )
        );
    }

    @Test
    @Transactional
    void patchNonExistingMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, materialRequisitionItemDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamMaterialRequisitionItem() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisitionItem.setId(longCount.incrementAndGet());

        // Create the MaterialRequisitionItem
        MaterialRequisitionItemDTO materialRequisitionItemDTO =
            materialRequisitionItemMapper.toDto(materialRequisitionItem);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionItemMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionItemDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the MaterialRequisitionItem in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteMaterialRequisitionItem() throws Exception {
        // Initialize the database
        materialRequisitionItemRepository.saveAndFlush(materialRequisitionItem);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the materialRequisitionItem
        restMaterialRequisitionItemMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, materialRequisitionItem.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return materialRequisitionItemRepository.count();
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

    protected MaterialRequisitionItem getPersistedMaterialRequisitionItem(
        MaterialRequisitionItem materialRequisitionItem
    ) {
        return materialRequisitionItemRepository
            .findById(materialRequisitionItem.getId())
            .orElseThrow();
    }

    protected void assertPersistedMaterialRequisitionItemToMatchAllProperties(
        MaterialRequisitionItem expectedMaterialRequisitionItem
    ) {
        assertMaterialRequisitionItemAllPropertiesEquals(
            expectedMaterialRequisitionItem,
            getPersistedMaterialRequisitionItem(expectedMaterialRequisitionItem)
        );
    }

    protected void assertPersistedMaterialRequisitionItemToMatchUpdatableProperties(
        MaterialRequisitionItem expectedMaterialRequisitionItem
    ) {
        assertMaterialRequisitionItemAllUpdatablePropertiesEquals(
            expectedMaterialRequisitionItem,
            getPersistedMaterialRequisitionItem(expectedMaterialRequisitionItem)
        );
    }
}

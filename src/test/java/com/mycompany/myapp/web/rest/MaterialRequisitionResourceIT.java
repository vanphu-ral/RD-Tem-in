package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.domain.MaterialRequisitionAsserts.*;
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
import com.mycompany.myapp.repository.MaterialRequisitionRepository;
import com.mycompany.myapp.service.dto.MaterialRequisitionDTO;
import com.mycompany.myapp.service.mapper.MaterialRequisitionMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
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
 * Integration tests for the {@link MaterialRequisitionResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser
class MaterialRequisitionResourceIT {

    private static final String DEFAULT_REQUEST_CODE = "AAAAAAAAAA";
    private static final String UPDATED_REQUEST_CODE = "BBBBBBBBBB";

    private static final Integer DEFAULT_DOC_ENTRY = 1;
    private static final Integer UPDATED_DOC_ENTRY = 2;
    private static final Integer SMALLER_DOC_ENTRY = 1 - 1;

    private static final Integer DEFAULT_DOC_NUM = 1;
    private static final Integer UPDATED_DOC_NUM = 2;
    private static final Integer SMALLER_DOC_NUM = 1 - 1;

    private static final String DEFAULT_DOC_TYPE = "AAAAAAAAAA";
    private static final String UPDATED_DOC_TYPE = "BBBBBBBBBB";

    private static final String DEFAULT_CANCELED = "N";
    private static final String UPDATED_CANCELED = "Y";

    private static final String DEFAULT_OBJ_TYPE = "AAAAAAAAAA";
    private static final String UPDATED_OBJ_TYPE = "BBBBBBBBBB";

    private static final LocalDate DEFAULT_DOC_DATE = LocalDate.ofEpochDay(0L);
    private static final LocalDate UPDATED_DOC_DATE = LocalDate.now(
        ZoneId.systemDefault()
    );
    private static final LocalDate SMALLER_DOC_DATE = LocalDate.ofEpochDay(-1L);

    private static final LocalDate DEFAULT_DOC_DUE_DATE = LocalDate.ofEpochDay(
        0L
    );
    private static final LocalDate UPDATED_DOC_DUE_DATE = LocalDate.now(
        ZoneId.systemDefault()
    );
    private static final LocalDate SMALLER_DOC_DUE_DATE = LocalDate.ofEpochDay(
        -1L
    );

    private static final LocalDate DEFAULT_TAX_DATE = LocalDate.ofEpochDay(0L);
    private static final LocalDate UPDATED_TAX_DATE = LocalDate.now(
        ZoneId.systemDefault()
    );
    private static final LocalDate SMALLER_TAX_DATE = LocalDate.ofEpochDay(-1L);

    private static final String DEFAULT_DOC_CUR = "AAA";
    private static final String UPDATED_DOC_CUR = "BBB";

    private static final BigDecimal DEFAULT_DOC_TOTAL = new BigDecimal(1);
    private static final BigDecimal UPDATED_DOC_TOTAL = new BigDecimal(2);
    private static final BigDecimal SMALLER_DOC_TOTAL = new BigDecimal(1 - 1);

    private static final BigDecimal DEFAULT_DOC_TOTAL_SY = new BigDecimal(1);
    private static final BigDecimal UPDATED_DOC_TOTAL_SY = new BigDecimal(2);
    private static final BigDecimal SMALLER_DOC_TOTAL_SY = new BigDecimal(
        1 - 1
    );

    private static final BigDecimal DEFAULT_MAX_1099 = new BigDecimal(1);
    private static final BigDecimal UPDATED_MAX_1099 = new BigDecimal(2);
    private static final BigDecimal SMALLER_MAX_1099 = new BigDecimal(1 - 1);

    private static final String DEFAULT_REF_1 = "AAAAAAAAAA";
    private static final String UPDATED_REF_1 = "BBBBBBBBBB";

    private static final String DEFAULT_JRNL_MEMO = "AAAAAAAAAA";
    private static final String UPDATED_JRNL_MEMO = "BBBBBBBBBB";

    private static final Integer DEFAULT_DOC_TIME = 1;
    private static final Integer UPDATED_DOC_TIME = 2;
    private static final Integer SMALLER_DOC_TIME = 1 - 1;

    private static final String DEFAULT_FILLER = "AAAAAAAAAA";
    private static final String UPDATED_FILLER = "BBBBBBBBBB";

    private static final String DEFAULT_FROM_WHS_CODE = "AAAAAAAAAA";
    private static final String UPDATED_FROM_WHS_CODE = "BBBBBBBBBB";

    private static final String DEFAULT_TO_WHS_CODE = "AAAAAAAAAA";
    private static final String UPDATED_TO_WHS_CODE = "BBBBBBBBBB";

    private static final String DEFAULT_U_PUR_NV_GIAO = "AAAAAAAAAA";
    private static final String UPDATED_U_PUR_NV_GIAO = "BBBBBBBBBB";

    private static final String DEFAULT_U_PUR_NV_NHAN = "AAAAAAAAAA";
    private static final String UPDATED_U_PUR_NV_NHAN = "BBBBBBBBBB";

    private static final Integer DEFAULT_ITEM_COUNT = 1;
    private static final Integer UPDATED_ITEM_COUNT = 2;
    private static final Integer SMALLER_ITEM_COUNT = 1 - 1;

    private static final Integer DEFAULT_TOTAL_QUANTITY = 1;
    private static final Integer UPDATED_TOTAL_QUANTITY = 2;
    private static final Integer SMALLER_TOTAL_QUANTITY = 1 - 1;

    private static final Integer DEFAULT_USER_SIGN = 1;
    private static final Integer UPDATED_USER_SIGN = 2;
    private static final Integer SMALLER_USER_SIGN = 1 - 1;

    private static final Integer DEFAULT_STATION_ID = 1;
    private static final Integer UPDATED_STATION_ID = 2;
    private static final Integer SMALLER_STATION_ID = 1 - 1;

    private static final LocalDate DEFAULT_CREATE_DATE = LocalDate.ofEpochDay(
        0L
    );
    private static final LocalDate UPDATED_CREATE_DATE = LocalDate.now(
        ZoneId.systemDefault()
    );
    private static final LocalDate SMALLER_CREATE_DATE = LocalDate.ofEpochDay(
        -1L
    );

    private static final Integer DEFAULT_CREATE_TS = 1;
    private static final Integer UPDATED_CREATE_TS = 2;
    private static final Integer SMALLER_CREATE_TS = 1 - 1;

    private static final LocalDate DEFAULT_UPDATE_DATE = LocalDate.ofEpochDay(
        0L
    );
    private static final LocalDate UPDATED_UPDATE_DATE = LocalDate.now(
        ZoneId.systemDefault()
    );
    private static final LocalDate SMALLER_UPDATE_DATE = LocalDate.ofEpochDay(
        -1L
    );

    private static final Integer DEFAULT_UPDATE_TS = 1;
    private static final Integer UPDATED_UPDATE_TS = 2;
    private static final Integer SMALLER_UPDATE_TS = 1 - 1;

    private static final String DEFAULT_SOURCE = "AAAAAAAAAA";
    private static final String UPDATED_SOURCE = "BBBBBBBBBB";

    private static final Integer DEFAULT_APPROVER_SCENARIO_ID = 1;
    private static final Integer UPDATED_APPROVER_SCENARIO_ID = 2;
    private static final Integer SMALLER_APPROVER_SCENARIO_ID = 1 - 1;

    private static final String DEFAULT_APPROVER = "AAAAAAAAAA";
    private static final String UPDATED_APPROVER = "BBBBBBBBBB";

    private static final String DEFAULT_DESCRIPTION = "AAAAAAAAAA";
    private static final String UPDATED_DESCRIPTION = "BBBBBBBBBB";

    private static final String DEFAULT_STATUS = "AAAAAAAAAA";
    private static final String UPDATED_STATUS = "BBBBBBBBBB";

    private static final String DEFAULT_CREATED_BY = "AAAAAAAAAA";
    private static final String UPDATED_CREATED_BY = "BBBBBBBBBB";

    private static final Instant DEFAULT_CREATED_AT = Instant.ofEpochMilli(0L);
    private static final Instant UPDATED_CREATED_AT = Instant.now().truncatedTo(
        ChronoUnit.MILLIS
    );

    private static final String DEFAULT_UPDATED_BY = "AAAAAAAAAA";
    private static final String UPDATED_UPDATED_BY = "BBBBBBBBBB";

    private static final Instant DEFAULT_UPDATED_AT = Instant.ofEpochMilli(0L);
    private static final Instant UPDATED_UPDATED_AT = Instant.now().truncatedTo(
        ChronoUnit.MILLIS
    );

    private static final String DEFAULT_DELETED_BY = "AAAAAAAAAA";
    private static final String UPDATED_DELETED_BY = "BBBBBBBBBB";

    private static final Instant DEFAULT_DELETED_AT = Instant.ofEpochMilli(0L);
    private static final Instant UPDATED_DELETED_AT = Instant.now().truncatedTo(
        ChronoUnit.MILLIS
    );

    private static final String ENTITY_API_URL = "/api/material-requisitions";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    private static Random random = new Random();
    private static AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    @Autowired
    private ObjectMapper om;

    @Autowired
    private MaterialRequisitionRepository materialRequisitionRepository;

    @Autowired
    private MaterialRequisitionMapper materialRequisitionMapper;

    @Autowired
    private EntityManager em;

    @Autowired
    private MockMvc restMaterialRequisitionMockMvc;

    private MaterialRequisition materialRequisition;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static MaterialRequisition createEntity(EntityManager em) {
        MaterialRequisition materialRequisition = new MaterialRequisition()
            .requestCode(DEFAULT_REQUEST_CODE)
            .docEntry(DEFAULT_DOC_ENTRY)
            .docNum(DEFAULT_DOC_NUM)
            .docType(DEFAULT_DOC_TYPE)
            .canceled(DEFAULT_CANCELED)
            .objType(DEFAULT_OBJ_TYPE)
            .docDate(DEFAULT_DOC_DATE)
            .docDueDate(DEFAULT_DOC_DUE_DATE)
            .taxDate(DEFAULT_TAX_DATE)
            .docCur(DEFAULT_DOC_CUR)
            .docTotal(DEFAULT_DOC_TOTAL)
            .docTotalSy(DEFAULT_DOC_TOTAL_SY)
            .max1099(DEFAULT_MAX_1099)
            .ref1(DEFAULT_REF_1)
            .jrnlMemo(DEFAULT_JRNL_MEMO)
            .docTime(DEFAULT_DOC_TIME)
            .filler(DEFAULT_FILLER)
            .fromWhsCode(DEFAULT_FROM_WHS_CODE)
            .toWhsCode(DEFAULT_TO_WHS_CODE)
            .uPurNvGiao(DEFAULT_U_PUR_NV_GIAO)
            .uPurNvNhan(DEFAULT_U_PUR_NV_NHAN)
            .itemCount(DEFAULT_ITEM_COUNT)
            .totalQuantity(DEFAULT_TOTAL_QUANTITY)
            .userSign(DEFAULT_USER_SIGN)
            .stationId(DEFAULT_STATION_ID)
            .createDate(DEFAULT_CREATE_DATE)
            .createTs(DEFAULT_CREATE_TS)
            .updateDate(DEFAULT_UPDATE_DATE)
            .updateTs(DEFAULT_UPDATE_TS)
            .source(DEFAULT_SOURCE)
            .approverScenarioId(DEFAULT_APPROVER_SCENARIO_ID)
            .approver(DEFAULT_APPROVER)
            .description(DEFAULT_DESCRIPTION)
            .status(DEFAULT_STATUS)
            .createdBy(DEFAULT_CREATED_BY)
            .createdAt(DEFAULT_CREATED_AT)
            .updatedBy(DEFAULT_UPDATED_BY)
            .updatedAt(DEFAULT_UPDATED_AT)
            .deletedBy(DEFAULT_DELETED_BY)
            .deletedAt(DEFAULT_DELETED_AT);
        return materialRequisition;
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static MaterialRequisition createUpdatedEntity(EntityManager em) {
        MaterialRequisition materialRequisition = new MaterialRequisition()
            .requestCode(UPDATED_REQUEST_CODE)
            .docEntry(UPDATED_DOC_ENTRY)
            .docNum(UPDATED_DOC_NUM)
            .docType(UPDATED_DOC_TYPE)
            .canceled(UPDATED_CANCELED)
            .objType(UPDATED_OBJ_TYPE)
            .docDate(UPDATED_DOC_DATE)
            .docDueDate(UPDATED_DOC_DUE_DATE)
            .taxDate(UPDATED_TAX_DATE)
            .docCur(UPDATED_DOC_CUR)
            .docTotal(UPDATED_DOC_TOTAL)
            .docTotalSy(UPDATED_DOC_TOTAL_SY)
            .max1099(UPDATED_MAX_1099)
            .ref1(UPDATED_REF_1)
            .jrnlMemo(UPDATED_JRNL_MEMO)
            .docTime(UPDATED_DOC_TIME)
            .filler(UPDATED_FILLER)
            .fromWhsCode(UPDATED_FROM_WHS_CODE)
            .toWhsCode(UPDATED_TO_WHS_CODE)
            .uPurNvGiao(UPDATED_U_PUR_NV_GIAO)
            .uPurNvNhan(UPDATED_U_PUR_NV_NHAN)
            .itemCount(UPDATED_ITEM_COUNT)
            .totalQuantity(UPDATED_TOTAL_QUANTITY)
            .userSign(UPDATED_USER_SIGN)
            .stationId(UPDATED_STATION_ID)
            .createDate(UPDATED_CREATE_DATE)
            .createTs(UPDATED_CREATE_TS)
            .updateDate(UPDATED_UPDATE_DATE)
            .updateTs(UPDATED_UPDATE_TS)
            .source(UPDATED_SOURCE)
            .approverScenarioId(UPDATED_APPROVER_SCENARIO_ID)
            .approver(UPDATED_APPROVER)
            .description(UPDATED_DESCRIPTION)
            .status(UPDATED_STATUS)
            .createdBy(UPDATED_CREATED_BY)
            .createdAt(UPDATED_CREATED_AT)
            .updatedBy(UPDATED_UPDATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .deletedBy(UPDATED_DELETED_BY)
            .deletedAt(UPDATED_DELETED_AT);
        return materialRequisition;
    }

    @BeforeEach
    public void initTest() {
        materialRequisition = createEntity(em);
    }

    @Test
    @Transactional
    void createMaterialRequisition() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);
        var returnedMaterialRequisitionDTO = om.readValue(
            restMaterialRequisitionMockMvc
                .perform(
                    post(ENTITY_API_URL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsBytes(materialRequisitionDTO))
                )
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            MaterialRequisitionDTO.class
        );

        // Validate the MaterialRequisition in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedMaterialRequisition = materialRequisitionMapper.toEntity(
            returnedMaterialRequisitionDTO
        );
        assertMaterialRequisitionUpdatableFieldsEquals(
            returnedMaterialRequisition,
            getPersistedMaterialRequisition(returnedMaterialRequisition)
        );
    }

    @Test
    @Transactional
    void createMaterialRequisitionWithExistingId() throws Exception {
        // Create the MaterialRequisition with an existing ID
        materialRequisition.setId(1L);
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restMaterialRequisitionMockMvc
            .perform(
                post(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @Transactional
    void getAllMaterialRequisitions() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList
        restMaterialRequisitionMockMvc
            .perform(
                get(ENTITY_API_URL + "?sort=id,desc&deletedAt.specified=true")
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(materialRequisition.getId().intValue())
                )
            )
            .andExpect(
                jsonPath("$.[*].requestCode").value(
                    hasItem(DEFAULT_REQUEST_CODE)
                )
            )
            .andExpect(
                jsonPath("$.[*].docEntry").value(hasItem(DEFAULT_DOC_ENTRY))
            )
            .andExpect(jsonPath("$.[*].docNum").value(hasItem(DEFAULT_DOC_NUM)))
            .andExpect(
                jsonPath("$.[*].docType").value(hasItem(DEFAULT_DOC_TYPE))
            )
            .andExpect(
                jsonPath("$.[*].canceled").value(hasItem(DEFAULT_CANCELED))
            )
            .andExpect(
                jsonPath("$.[*].objType").value(hasItem(DEFAULT_OBJ_TYPE))
            )
            .andExpect(
                jsonPath("$.[*].docDate").value(
                    hasItem(DEFAULT_DOC_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].docDueDate").value(
                    hasItem(DEFAULT_DOC_DUE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].taxDate").value(
                    hasItem(DEFAULT_TAX_DATE.toString())
                )
            )
            .andExpect(jsonPath("$.[*].docCur").value(hasItem(DEFAULT_DOC_CUR)))
            .andExpect(
                jsonPath("$.[*].docTotal").value(
                    hasItem(sameNumber(DEFAULT_DOC_TOTAL))
                )
            )
            .andExpect(
                jsonPath("$.[*].docTotalSy").value(
                    hasItem(sameNumber(DEFAULT_DOC_TOTAL_SY))
                )
            )
            .andExpect(
                jsonPath("$.[*].max1099").value(
                    hasItem(sameNumber(DEFAULT_MAX_1099))
                )
            )
            .andExpect(jsonPath("$.[*].ref1").value(hasItem(DEFAULT_REF_1)))
            .andExpect(
                jsonPath("$.[*].jrnlMemo").value(hasItem(DEFAULT_JRNL_MEMO))
            )
            .andExpect(
                jsonPath("$.[*].docTime").value(hasItem(DEFAULT_DOC_TIME))
            )
            .andExpect(jsonPath("$.[*].filler").value(hasItem(DEFAULT_FILLER)))
            .andExpect(
                jsonPath("$.[*].fromWhsCode").value(
                    hasItem(DEFAULT_FROM_WHS_CODE)
                )
            )
            .andExpect(
                jsonPath("$.[*].toWhsCode").value(hasItem(DEFAULT_TO_WHS_CODE))
            )
            .andExpect(
                jsonPath("$.[*].uPurNvGiao").value(
                    hasItem(DEFAULT_U_PUR_NV_GIAO)
                )
            )
            .andExpect(
                jsonPath("$.[*].uPurNvNhan").value(
                    hasItem(DEFAULT_U_PUR_NV_NHAN)
                )
            )
            .andExpect(
                jsonPath("$.[*].itemCount").value(hasItem(DEFAULT_ITEM_COUNT))
            )
            .andExpect(
                jsonPath("$.[*].totalQuantity").value(
                    hasItem(DEFAULT_TOTAL_QUANTITY)
                )
            )
            .andExpect(
                jsonPath("$.[*].userSign").value(hasItem(DEFAULT_USER_SIGN))
            )
            .andExpect(
                jsonPath("$.[*].stationId").value(hasItem(DEFAULT_STATION_ID))
            )
            .andExpect(
                jsonPath("$.[*].createDate").value(
                    hasItem(DEFAULT_CREATE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].createTs").value(hasItem(DEFAULT_CREATE_TS))
            )
            .andExpect(
                jsonPath("$.[*].updateDate").value(
                    hasItem(DEFAULT_UPDATE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].updateTs").value(hasItem(DEFAULT_UPDATE_TS))
            )
            .andExpect(jsonPath("$.[*].source").value(hasItem(DEFAULT_SOURCE)))
            .andExpect(
                jsonPath("$.[*].approverScenarioId").value(
                    hasItem(DEFAULT_APPROVER_SCENARIO_ID)
                )
            )
            .andExpect(
                jsonPath("$.[*].approver").value(hasItem(DEFAULT_APPROVER))
            )
            .andExpect(
                jsonPath("$.[*].description").value(
                    hasItem(DEFAULT_DESCRIPTION)
                )
            )
            .andExpect(jsonPath("$.[*].status").value(hasItem(DEFAULT_STATUS)))
            .andExpect(
                jsonPath("$.[*].createdBy").value(hasItem(DEFAULT_CREATED_BY))
            )
            .andExpect(
                jsonPath("$.[*].createdAt").value(
                    hasItem(DEFAULT_CREATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].updatedBy").value(hasItem(DEFAULT_UPDATED_BY))
            )
            .andExpect(
                jsonPath("$.[*].updatedAt").value(
                    hasItem(DEFAULT_UPDATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].deletedBy").value(hasItem(DEFAULT_DELETED_BY))
            )
            .andExpect(
                jsonPath("$.[*].deletedAt").value(
                    hasItem(DEFAULT_DELETED_AT.toString())
                )
            );
    }

    @Test
    @Transactional
    void getMaterialRequisition() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get the materialRequisition
        restMaterialRequisitionMockMvc
            .perform(get(ENTITY_API_URL_ID, materialRequisition.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.id").value(materialRequisition.getId().intValue())
            )
            .andExpect(jsonPath("$.requestCode").value(DEFAULT_REQUEST_CODE))
            .andExpect(jsonPath("$.docEntry").value(DEFAULT_DOC_ENTRY))
            .andExpect(jsonPath("$.docNum").value(DEFAULT_DOC_NUM))
            .andExpect(jsonPath("$.docType").value(DEFAULT_DOC_TYPE))
            .andExpect(jsonPath("$.canceled").value(DEFAULT_CANCELED))
            .andExpect(jsonPath("$.objType").value(DEFAULT_OBJ_TYPE))
            .andExpect(jsonPath("$.docDate").value(DEFAULT_DOC_DATE.toString()))
            .andExpect(
                jsonPath("$.docDueDate").value(DEFAULT_DOC_DUE_DATE.toString())
            )
            .andExpect(jsonPath("$.taxDate").value(DEFAULT_TAX_DATE.toString()))
            .andExpect(jsonPath("$.docCur").value(DEFAULT_DOC_CUR))
            .andExpect(
                jsonPath("$.docTotal").value(sameNumber(DEFAULT_DOC_TOTAL))
            )
            .andExpect(
                jsonPath("$.docTotalSy").value(sameNumber(DEFAULT_DOC_TOTAL_SY))
            )
            .andExpect(
                jsonPath("$.max1099").value(sameNumber(DEFAULT_MAX_1099))
            )
            .andExpect(jsonPath("$.ref1").value(DEFAULT_REF_1))
            .andExpect(jsonPath("$.jrnlMemo").value(DEFAULT_JRNL_MEMO))
            .andExpect(jsonPath("$.docTime").value(DEFAULT_DOC_TIME))
            .andExpect(jsonPath("$.filler").value(DEFAULT_FILLER))
            .andExpect(jsonPath("$.fromWhsCode").value(DEFAULT_FROM_WHS_CODE))
            .andExpect(jsonPath("$.toWhsCode").value(DEFAULT_TO_WHS_CODE))
            .andExpect(jsonPath("$.uPurNvGiao").value(DEFAULT_U_PUR_NV_GIAO))
            .andExpect(jsonPath("$.uPurNvNhan").value(DEFAULT_U_PUR_NV_NHAN))
            .andExpect(jsonPath("$.itemCount").value(DEFAULT_ITEM_COUNT))
            .andExpect(
                jsonPath("$.totalQuantity").value(DEFAULT_TOTAL_QUANTITY)
            )
            .andExpect(jsonPath("$.userSign").value(DEFAULT_USER_SIGN))
            .andExpect(jsonPath("$.stationId").value(DEFAULT_STATION_ID))
            .andExpect(
                jsonPath("$.createDate").value(DEFAULT_CREATE_DATE.toString())
            )
            .andExpect(jsonPath("$.createTs").value(DEFAULT_CREATE_TS))
            .andExpect(
                jsonPath("$.updateDate").value(DEFAULT_UPDATE_DATE.toString())
            )
            .andExpect(jsonPath("$.updateTs").value(DEFAULT_UPDATE_TS))
            .andExpect(jsonPath("$.source").value(DEFAULT_SOURCE))
            .andExpect(
                jsonPath("$.approverScenarioId").value(
                    DEFAULT_APPROVER_SCENARIO_ID
                )
            )
            .andExpect(jsonPath("$.approver").value(DEFAULT_APPROVER))
            .andExpect(jsonPath("$.description").value(DEFAULT_DESCRIPTION))
            .andExpect(jsonPath("$.status").value(DEFAULT_STATUS))
            .andExpect(jsonPath("$.createdBy").value(DEFAULT_CREATED_BY))
            .andExpect(
                jsonPath("$.createdAt").value(DEFAULT_CREATED_AT.toString())
            )
            .andExpect(jsonPath("$.updatedBy").value(DEFAULT_UPDATED_BY))
            .andExpect(
                jsonPath("$.updatedAt").value(DEFAULT_UPDATED_AT.toString())
            )
            .andExpect(jsonPath("$.deletedBy").value(DEFAULT_DELETED_BY))
            .andExpect(
                jsonPath("$.deletedAt").value(DEFAULT_DELETED_AT.toString())
            );
    }

    @Test
    @Transactional
    void getMaterialRequisitionsByIdFiltering() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        Long id = materialRequisition.getId();

        defaultMaterialRequisitionFiltering(
            "id.equals=" + id,
            "id.notEquals=" + id
        );

        defaultMaterialRequisitionFiltering(
            "id.greaterThanOrEqual=" + id,
            "id.greaterThan=" + id
        );

        defaultMaterialRequisitionFiltering(
            "id.lessThanOrEqual=" + id,
            "id.lessThan=" + id
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRequestCodeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where requestCode equals to
        defaultMaterialRequisitionFiltering(
            "requestCode.equals=" + DEFAULT_REQUEST_CODE,
            "requestCode.equals=" + UPDATED_REQUEST_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRequestCodeIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where requestCode in
        defaultMaterialRequisitionFiltering(
            "requestCode.in=" +
            DEFAULT_REQUEST_CODE +
            "," +
            UPDATED_REQUEST_CODE,
            "requestCode.in=" + UPDATED_REQUEST_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRequestCodeIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where requestCode is not null
        defaultMaterialRequisitionFiltering(
            "requestCode.specified=true",
            "requestCode.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRequestCodeContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where requestCode contains
        defaultMaterialRequisitionFiltering(
            "requestCode.contains=" + DEFAULT_REQUEST_CODE,
            "requestCode.contains=" + UPDATED_REQUEST_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRequestCodeNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where requestCode does not contain
        defaultMaterialRequisitionFiltering(
            "requestCode.doesNotContain=" + UPDATED_REQUEST_CODE,
            "requestCode.doesNotContain=" + DEFAULT_REQUEST_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry equals to
        defaultMaterialRequisitionFiltering(
            "docEntry.equals=" + DEFAULT_DOC_ENTRY,
            "docEntry.equals=" + UPDATED_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry in
        defaultMaterialRequisitionFiltering(
            "docEntry.in=" + DEFAULT_DOC_ENTRY + "," + UPDATED_DOC_ENTRY,
            "docEntry.in=" + UPDATED_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry is not null
        defaultMaterialRequisitionFiltering(
            "docEntry.specified=true",
            "docEntry.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docEntry.greaterThanOrEqual=" + DEFAULT_DOC_ENTRY,
            "docEntry.greaterThanOrEqual=" + UPDATED_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docEntry.lessThanOrEqual=" + DEFAULT_DOC_ENTRY,
            "docEntry.lessThanOrEqual=" + SMALLER_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry is less than
        defaultMaterialRequisitionFiltering(
            "docEntry.lessThan=" + UPDATED_DOC_ENTRY,
            "docEntry.lessThan=" + DEFAULT_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocEntryIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docEntry is greater than
        defaultMaterialRequisitionFiltering(
            "docEntry.greaterThan=" + SMALLER_DOC_ENTRY,
            "docEntry.greaterThan=" + DEFAULT_DOC_ENTRY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum equals to
        defaultMaterialRequisitionFiltering(
            "docNum.equals=" + DEFAULT_DOC_NUM,
            "docNum.equals=" + UPDATED_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum in
        defaultMaterialRequisitionFiltering(
            "docNum.in=" + DEFAULT_DOC_NUM + "," + UPDATED_DOC_NUM,
            "docNum.in=" + UPDATED_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum is not null
        defaultMaterialRequisitionFiltering(
            "docNum.specified=true",
            "docNum.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docNum.greaterThanOrEqual=" + DEFAULT_DOC_NUM,
            "docNum.greaterThanOrEqual=" + UPDATED_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docNum.lessThanOrEqual=" + DEFAULT_DOC_NUM,
            "docNum.lessThanOrEqual=" + SMALLER_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum is less than
        defaultMaterialRequisitionFiltering(
            "docNum.lessThan=" + UPDATED_DOC_NUM,
            "docNum.lessThan=" + DEFAULT_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocNumIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docNum is greater than
        defaultMaterialRequisitionFiltering(
            "docNum.greaterThan=" + SMALLER_DOC_NUM,
            "docNum.greaterThan=" + DEFAULT_DOC_NUM
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTypeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docType equals to
        defaultMaterialRequisitionFiltering(
            "docType.equals=" + DEFAULT_DOC_TYPE,
            "docType.equals=" + UPDATED_DOC_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTypeIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docType in
        defaultMaterialRequisitionFiltering(
            "docType.in=" + DEFAULT_DOC_TYPE + "," + UPDATED_DOC_TYPE,
            "docType.in=" + UPDATED_DOC_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTypeIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docType is not null
        defaultMaterialRequisitionFiltering(
            "docType.specified=true",
            "docType.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTypeContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docType contains
        defaultMaterialRequisitionFiltering(
            "docType.contains=" + DEFAULT_DOC_TYPE,
            "docType.contains=" + UPDATED_DOC_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTypeNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docType does not contain
        defaultMaterialRequisitionFiltering(
            "docType.doesNotContain=" + UPDATED_DOC_TYPE,
            "docType.doesNotContain=" + DEFAULT_DOC_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCanceledIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where canceled equals to
        defaultMaterialRequisitionFiltering(
            "canceled.equals=" + DEFAULT_CANCELED,
            "canceled.equals=" + UPDATED_CANCELED
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCanceledIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where canceled in
        defaultMaterialRequisitionFiltering(
            "canceled.in=" + DEFAULT_CANCELED + "," + UPDATED_CANCELED,
            "canceled.in=" + UPDATED_CANCELED
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCanceledIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where canceled is not null
        defaultMaterialRequisitionFiltering(
            "canceled.specified=true",
            "canceled.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCanceledContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where canceled contains
        defaultMaterialRequisitionFiltering(
            "canceled.contains=" + DEFAULT_CANCELED,
            "canceled.contains=" + UPDATED_CANCELED
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCanceledNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where canceled does not contain
        defaultMaterialRequisitionFiltering(
            "canceled.doesNotContain=" + UPDATED_CANCELED,
            "canceled.doesNotContain=" + DEFAULT_CANCELED
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByObjTypeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where objType equals to
        defaultMaterialRequisitionFiltering(
            "objType.equals=" + DEFAULT_OBJ_TYPE,
            "objType.equals=" + UPDATED_OBJ_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByObjTypeIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where objType in
        defaultMaterialRequisitionFiltering(
            "objType.in=" + DEFAULT_OBJ_TYPE + "," + UPDATED_OBJ_TYPE,
            "objType.in=" + UPDATED_OBJ_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByObjTypeIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where objType is not null
        defaultMaterialRequisitionFiltering(
            "objType.specified=true",
            "objType.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByObjTypeContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where objType contains
        defaultMaterialRequisitionFiltering(
            "objType.contains=" + DEFAULT_OBJ_TYPE,
            "objType.contains=" + UPDATED_OBJ_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByObjTypeNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where objType does not contain
        defaultMaterialRequisitionFiltering(
            "objType.doesNotContain=" + UPDATED_OBJ_TYPE,
            "objType.doesNotContain=" + DEFAULT_OBJ_TYPE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate equals to
        defaultMaterialRequisitionFiltering(
            "docDate.equals=" + DEFAULT_DOC_DATE,
            "docDate.equals=" + UPDATED_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate in
        defaultMaterialRequisitionFiltering(
            "docDate.in=" + DEFAULT_DOC_DATE + "," + UPDATED_DOC_DATE,
            "docDate.in=" + UPDATED_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate is not null
        defaultMaterialRequisitionFiltering(
            "docDate.specified=true",
            "docDate.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docDate.greaterThanOrEqual=" + DEFAULT_DOC_DATE,
            "docDate.greaterThanOrEqual=" + UPDATED_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docDate.lessThanOrEqual=" + DEFAULT_DOC_DATE,
            "docDate.lessThanOrEqual=" + SMALLER_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate is less than
        defaultMaterialRequisitionFiltering(
            "docDate.lessThan=" + UPDATED_DOC_DATE,
            "docDate.lessThan=" + DEFAULT_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDateIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDate is greater than
        defaultMaterialRequisitionFiltering(
            "docDate.greaterThan=" + SMALLER_DOC_DATE,
            "docDate.greaterThan=" + DEFAULT_DOC_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate equals to
        defaultMaterialRequisitionFiltering(
            "docDueDate.equals=" + DEFAULT_DOC_DUE_DATE,
            "docDueDate.equals=" + UPDATED_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate in
        defaultMaterialRequisitionFiltering(
            "docDueDate.in=" +
            DEFAULT_DOC_DUE_DATE +
            "," +
            UPDATED_DOC_DUE_DATE,
            "docDueDate.in=" + UPDATED_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate is not null
        defaultMaterialRequisitionFiltering(
            "docDueDate.specified=true",
            "docDueDate.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docDueDate.greaterThanOrEqual=" + DEFAULT_DOC_DUE_DATE,
            "docDueDate.greaterThanOrEqual=" + UPDATED_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docDueDate.lessThanOrEqual=" + DEFAULT_DOC_DUE_DATE,
            "docDueDate.lessThanOrEqual=" + SMALLER_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate is less than
        defaultMaterialRequisitionFiltering(
            "docDueDate.lessThan=" + UPDATED_DOC_DUE_DATE,
            "docDueDate.lessThan=" + DEFAULT_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocDueDateIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docDueDate is greater than
        defaultMaterialRequisitionFiltering(
            "docDueDate.greaterThan=" + SMALLER_DOC_DUE_DATE,
            "docDueDate.greaterThan=" + DEFAULT_DOC_DUE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate equals to
        defaultMaterialRequisitionFiltering(
            "taxDate.equals=" + DEFAULT_TAX_DATE,
            "taxDate.equals=" + UPDATED_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate in
        defaultMaterialRequisitionFiltering(
            "taxDate.in=" + DEFAULT_TAX_DATE + "," + UPDATED_TAX_DATE,
            "taxDate.in=" + UPDATED_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate is not null
        defaultMaterialRequisitionFiltering(
            "taxDate.specified=true",
            "taxDate.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "taxDate.greaterThanOrEqual=" + DEFAULT_TAX_DATE,
            "taxDate.greaterThanOrEqual=" + UPDATED_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate is less than or equal to
        defaultMaterialRequisitionFiltering(
            "taxDate.lessThanOrEqual=" + DEFAULT_TAX_DATE,
            "taxDate.lessThanOrEqual=" + SMALLER_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate is less than
        defaultMaterialRequisitionFiltering(
            "taxDate.lessThan=" + UPDATED_TAX_DATE,
            "taxDate.lessThan=" + DEFAULT_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTaxDateIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where taxDate is greater than
        defaultMaterialRequisitionFiltering(
            "taxDate.greaterThan=" + SMALLER_TAX_DATE,
            "taxDate.greaterThan=" + DEFAULT_TAX_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocCurIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docCur equals to
        defaultMaterialRequisitionFiltering(
            "docCur.equals=" + DEFAULT_DOC_CUR,
            "docCur.equals=" + UPDATED_DOC_CUR
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocCurIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docCur in
        defaultMaterialRequisitionFiltering(
            "docCur.in=" + DEFAULT_DOC_CUR + "," + UPDATED_DOC_CUR,
            "docCur.in=" + UPDATED_DOC_CUR
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocCurIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docCur is not null
        defaultMaterialRequisitionFiltering(
            "docCur.specified=true",
            "docCur.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocCurContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docCur contains
        defaultMaterialRequisitionFiltering(
            "docCur.contains=" + DEFAULT_DOC_CUR,
            "docCur.contains=" + UPDATED_DOC_CUR
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocCurNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docCur does not contain
        defaultMaterialRequisitionFiltering(
            "docCur.doesNotContain=" + UPDATED_DOC_CUR,
            "docCur.doesNotContain=" + DEFAULT_DOC_CUR
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal equals to
        defaultMaterialRequisitionFiltering(
            "docTotal.equals=" + DEFAULT_DOC_TOTAL,
            "docTotal.equals=" + UPDATED_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal in
        defaultMaterialRequisitionFiltering(
            "docTotal.in=" + DEFAULT_DOC_TOTAL + "," + UPDATED_DOC_TOTAL,
            "docTotal.in=" + UPDATED_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal is not null
        defaultMaterialRequisitionFiltering(
            "docTotal.specified=true",
            "docTotal.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docTotal.greaterThanOrEqual=" + DEFAULT_DOC_TOTAL,
            "docTotal.greaterThanOrEqual=" + UPDATED_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docTotal.lessThanOrEqual=" + DEFAULT_DOC_TOTAL,
            "docTotal.lessThanOrEqual=" + SMALLER_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal is less than
        defaultMaterialRequisitionFiltering(
            "docTotal.lessThan=" + UPDATED_DOC_TOTAL,
            "docTotal.lessThan=" + DEFAULT_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotal is greater than
        defaultMaterialRequisitionFiltering(
            "docTotal.greaterThan=" + SMALLER_DOC_TOTAL,
            "docTotal.greaterThan=" + DEFAULT_DOC_TOTAL
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy equals to
        defaultMaterialRequisitionFiltering(
            "docTotalSy.equals=" + DEFAULT_DOC_TOTAL_SY,
            "docTotalSy.equals=" + UPDATED_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy in
        defaultMaterialRequisitionFiltering(
            "docTotalSy.in=" +
            DEFAULT_DOC_TOTAL_SY +
            "," +
            UPDATED_DOC_TOTAL_SY,
            "docTotalSy.in=" + UPDATED_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy is not null
        defaultMaterialRequisitionFiltering(
            "docTotalSy.specified=true",
            "docTotalSy.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docTotalSy.greaterThanOrEqual=" + DEFAULT_DOC_TOTAL_SY,
            "docTotalSy.greaterThanOrEqual=" + UPDATED_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docTotalSy.lessThanOrEqual=" + DEFAULT_DOC_TOTAL_SY,
            "docTotalSy.lessThanOrEqual=" + SMALLER_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy is less than
        defaultMaterialRequisitionFiltering(
            "docTotalSy.lessThan=" + UPDATED_DOC_TOTAL_SY,
            "docTotalSy.lessThan=" + DEFAULT_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTotalSyIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTotalSy is greater than
        defaultMaterialRequisitionFiltering(
            "docTotalSy.greaterThan=" + SMALLER_DOC_TOTAL_SY,
            "docTotalSy.greaterThan=" + DEFAULT_DOC_TOTAL_SY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 equals to
        defaultMaterialRequisitionFiltering(
            "max1099.equals=" + DEFAULT_MAX_1099,
            "max1099.equals=" + UPDATED_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 in
        defaultMaterialRequisitionFiltering(
            "max1099.in=" + DEFAULT_MAX_1099 + "," + UPDATED_MAX_1099,
            "max1099.in=" + UPDATED_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 is not null
        defaultMaterialRequisitionFiltering(
            "max1099.specified=true",
            "max1099.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "max1099.greaterThanOrEqual=" + DEFAULT_MAX_1099,
            "max1099.greaterThanOrEqual=" + UPDATED_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 is less than or equal to
        defaultMaterialRequisitionFiltering(
            "max1099.lessThanOrEqual=" + DEFAULT_MAX_1099,
            "max1099.lessThanOrEqual=" + SMALLER_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 is less than
        defaultMaterialRequisitionFiltering(
            "max1099.lessThan=" + UPDATED_MAX_1099,
            "max1099.lessThan=" + DEFAULT_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByMax1099IsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where max1099 is greater than
        defaultMaterialRequisitionFiltering(
            "max1099.greaterThan=" + SMALLER_MAX_1099,
            "max1099.greaterThan=" + DEFAULT_MAX_1099
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRef1IsEqualToSomething() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where ref1 equals to
        defaultMaterialRequisitionFiltering(
            "ref1.equals=" + DEFAULT_REF_1,
            "ref1.equals=" + UPDATED_REF_1
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRef1IsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where ref1 in
        defaultMaterialRequisitionFiltering(
            "ref1.in=" + DEFAULT_REF_1 + "," + UPDATED_REF_1,
            "ref1.in=" + UPDATED_REF_1
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRef1IsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where ref1 is not null
        defaultMaterialRequisitionFiltering(
            "ref1.specified=true",
            "ref1.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRef1ContainsSomething() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where ref1 contains
        defaultMaterialRequisitionFiltering(
            "ref1.contains=" + DEFAULT_REF_1,
            "ref1.contains=" + UPDATED_REF_1
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByRef1NotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where ref1 does not contain
        defaultMaterialRequisitionFiltering(
            "ref1.doesNotContain=" + UPDATED_REF_1,
            "ref1.doesNotContain=" + DEFAULT_REF_1
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByJrnlMemoIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where jrnlMemo equals to
        defaultMaterialRequisitionFiltering(
            "jrnlMemo.equals=" + DEFAULT_JRNL_MEMO,
            "jrnlMemo.equals=" + UPDATED_JRNL_MEMO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByJrnlMemoIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where jrnlMemo in
        defaultMaterialRequisitionFiltering(
            "jrnlMemo.in=" + DEFAULT_JRNL_MEMO + "," + UPDATED_JRNL_MEMO,
            "jrnlMemo.in=" + UPDATED_JRNL_MEMO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByJrnlMemoIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where jrnlMemo is not null
        defaultMaterialRequisitionFiltering(
            "jrnlMemo.specified=true",
            "jrnlMemo.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByJrnlMemoContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where jrnlMemo contains
        defaultMaterialRequisitionFiltering(
            "jrnlMemo.contains=" + DEFAULT_JRNL_MEMO,
            "jrnlMemo.contains=" + UPDATED_JRNL_MEMO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByJrnlMemoNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where jrnlMemo does not contain
        defaultMaterialRequisitionFiltering(
            "jrnlMemo.doesNotContain=" + UPDATED_JRNL_MEMO,
            "jrnlMemo.doesNotContain=" + DEFAULT_JRNL_MEMO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime equals to
        defaultMaterialRequisitionFiltering(
            "docTime.equals=" + DEFAULT_DOC_TIME,
            "docTime.equals=" + UPDATED_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime in
        defaultMaterialRequisitionFiltering(
            "docTime.in=" + DEFAULT_DOC_TIME + "," + UPDATED_DOC_TIME,
            "docTime.in=" + UPDATED_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime is not null
        defaultMaterialRequisitionFiltering(
            "docTime.specified=true",
            "docTime.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "docTime.greaterThanOrEqual=" + DEFAULT_DOC_TIME,
            "docTime.greaterThanOrEqual=" + UPDATED_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime is less than or equal to
        defaultMaterialRequisitionFiltering(
            "docTime.lessThanOrEqual=" + DEFAULT_DOC_TIME,
            "docTime.lessThanOrEqual=" + SMALLER_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime is less than
        defaultMaterialRequisitionFiltering(
            "docTime.lessThan=" + UPDATED_DOC_TIME,
            "docTime.lessThan=" + DEFAULT_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDocTimeIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where docTime is greater than
        defaultMaterialRequisitionFiltering(
            "docTime.greaterThan=" + SMALLER_DOC_TIME,
            "docTime.greaterThan=" + DEFAULT_DOC_TIME
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFillerIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where filler equals to
        defaultMaterialRequisitionFiltering(
            "filler.equals=" + DEFAULT_FILLER,
            "filler.equals=" + UPDATED_FILLER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFillerIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where filler in
        defaultMaterialRequisitionFiltering(
            "filler.in=" + DEFAULT_FILLER + "," + UPDATED_FILLER,
            "filler.in=" + UPDATED_FILLER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFillerIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where filler is not null
        defaultMaterialRequisitionFiltering(
            "filler.specified=true",
            "filler.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFillerContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where filler contains
        defaultMaterialRequisitionFiltering(
            "filler.contains=" + DEFAULT_FILLER,
            "filler.contains=" + UPDATED_FILLER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFillerNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where filler does not contain
        defaultMaterialRequisitionFiltering(
            "filler.doesNotContain=" + UPDATED_FILLER,
            "filler.doesNotContain=" + DEFAULT_FILLER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFromWhsCodeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where fromWhsCode equals to
        defaultMaterialRequisitionFiltering(
            "fromWhsCode.equals=" + DEFAULT_FROM_WHS_CODE,
            "fromWhsCode.equals=" + UPDATED_FROM_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFromWhsCodeIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where fromWhsCode in
        defaultMaterialRequisitionFiltering(
            "fromWhsCode.in=" +
            DEFAULT_FROM_WHS_CODE +
            "," +
            UPDATED_FROM_WHS_CODE,
            "fromWhsCode.in=" + UPDATED_FROM_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFromWhsCodeIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where fromWhsCode is not null
        defaultMaterialRequisitionFiltering(
            "fromWhsCode.specified=true",
            "fromWhsCode.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFromWhsCodeContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where fromWhsCode contains
        defaultMaterialRequisitionFiltering(
            "fromWhsCode.contains=" + DEFAULT_FROM_WHS_CODE,
            "fromWhsCode.contains=" + UPDATED_FROM_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByFromWhsCodeNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where fromWhsCode does not contain
        defaultMaterialRequisitionFiltering(
            "fromWhsCode.doesNotContain=" + UPDATED_FROM_WHS_CODE,
            "fromWhsCode.doesNotContain=" + DEFAULT_FROM_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByToWhsCodeIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where toWhsCode equals to
        defaultMaterialRequisitionFiltering(
            "toWhsCode.equals=" + DEFAULT_TO_WHS_CODE,
            "toWhsCode.equals=" + UPDATED_TO_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByToWhsCodeIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where toWhsCode in
        defaultMaterialRequisitionFiltering(
            "toWhsCode.in=" + DEFAULT_TO_WHS_CODE + "," + UPDATED_TO_WHS_CODE,
            "toWhsCode.in=" + UPDATED_TO_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByToWhsCodeIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where toWhsCode is not null
        defaultMaterialRequisitionFiltering(
            "toWhsCode.specified=true",
            "toWhsCode.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByToWhsCodeContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where toWhsCode contains
        defaultMaterialRequisitionFiltering(
            "toWhsCode.contains=" + DEFAULT_TO_WHS_CODE,
            "toWhsCode.contains=" + UPDATED_TO_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByToWhsCodeNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where toWhsCode does not contain
        defaultMaterialRequisitionFiltering(
            "toWhsCode.doesNotContain=" + UPDATED_TO_WHS_CODE,
            "toWhsCode.doesNotContain=" + DEFAULT_TO_WHS_CODE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvGiaoIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvGiao equals to
        defaultMaterialRequisitionFiltering(
            "uPurNvGiao.equals=" + DEFAULT_U_PUR_NV_GIAO,
            "uPurNvGiao.equals=" + UPDATED_U_PUR_NV_GIAO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvGiaoIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvGiao in
        defaultMaterialRequisitionFiltering(
            "uPurNvGiao.in=" +
            DEFAULT_U_PUR_NV_GIAO +
            "," +
            UPDATED_U_PUR_NV_GIAO,
            "uPurNvGiao.in=" + UPDATED_U_PUR_NV_GIAO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvGiaoIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvGiao is not null
        defaultMaterialRequisitionFiltering(
            "uPurNvGiao.specified=true",
            "uPurNvGiao.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvGiaoContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvGiao contains
        defaultMaterialRequisitionFiltering(
            "uPurNvGiao.contains=" + DEFAULT_U_PUR_NV_GIAO,
            "uPurNvGiao.contains=" + UPDATED_U_PUR_NV_GIAO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvGiaoNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvGiao does not contain
        defaultMaterialRequisitionFiltering(
            "uPurNvGiao.doesNotContain=" + UPDATED_U_PUR_NV_GIAO,
            "uPurNvGiao.doesNotContain=" + DEFAULT_U_PUR_NV_GIAO
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvNhanIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvNhan equals to
        defaultMaterialRequisitionFiltering(
            "uPurNvNhan.equals=" + DEFAULT_U_PUR_NV_NHAN,
            "uPurNvNhan.equals=" + UPDATED_U_PUR_NV_NHAN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvNhanIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvNhan in
        defaultMaterialRequisitionFiltering(
            "uPurNvNhan.in=" +
            DEFAULT_U_PUR_NV_NHAN +
            "," +
            UPDATED_U_PUR_NV_NHAN,
            "uPurNvNhan.in=" + UPDATED_U_PUR_NV_NHAN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvNhanIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvNhan is not null
        defaultMaterialRequisitionFiltering(
            "uPurNvNhan.specified=true",
            "uPurNvNhan.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvNhanContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvNhan contains
        defaultMaterialRequisitionFiltering(
            "uPurNvNhan.contains=" + DEFAULT_U_PUR_NV_NHAN,
            "uPurNvNhan.contains=" + UPDATED_U_PUR_NV_NHAN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByuPurNvNhanNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where uPurNvNhan does not contain
        defaultMaterialRequisitionFiltering(
            "uPurNvNhan.doesNotContain=" + UPDATED_U_PUR_NV_NHAN,
            "uPurNvNhan.doesNotContain=" + DEFAULT_U_PUR_NV_NHAN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount equals to
        defaultMaterialRequisitionFiltering(
            "itemCount.equals=" + DEFAULT_ITEM_COUNT,
            "itemCount.equals=" + UPDATED_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount in
        defaultMaterialRequisitionFiltering(
            "itemCount.in=" + DEFAULT_ITEM_COUNT + "," + UPDATED_ITEM_COUNT,
            "itemCount.in=" + UPDATED_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount is not null
        defaultMaterialRequisitionFiltering(
            "itemCount.specified=true",
            "itemCount.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "itemCount.greaterThanOrEqual=" + DEFAULT_ITEM_COUNT,
            "itemCount.greaterThanOrEqual=" + UPDATED_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount is less than or equal to
        defaultMaterialRequisitionFiltering(
            "itemCount.lessThanOrEqual=" + DEFAULT_ITEM_COUNT,
            "itemCount.lessThanOrEqual=" + SMALLER_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount is less than
        defaultMaterialRequisitionFiltering(
            "itemCount.lessThan=" + UPDATED_ITEM_COUNT,
            "itemCount.lessThan=" + DEFAULT_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByItemCountIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where itemCount is greater than
        defaultMaterialRequisitionFiltering(
            "itemCount.greaterThan=" + SMALLER_ITEM_COUNT,
            "itemCount.greaterThan=" + DEFAULT_ITEM_COUNT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity equals to
        defaultMaterialRequisitionFiltering(
            "totalQuantity.equals=" + DEFAULT_TOTAL_QUANTITY,
            "totalQuantity.equals=" + UPDATED_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity in
        defaultMaterialRequisitionFiltering(
            "totalQuantity.in=" +
            DEFAULT_TOTAL_QUANTITY +
            "," +
            UPDATED_TOTAL_QUANTITY,
            "totalQuantity.in=" + UPDATED_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity is not null
        defaultMaterialRequisitionFiltering(
            "totalQuantity.specified=true",
            "totalQuantity.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "totalQuantity.greaterThanOrEqual=" + DEFAULT_TOTAL_QUANTITY,
            "totalQuantity.greaterThanOrEqual=" + UPDATED_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity is less than or equal to
        defaultMaterialRequisitionFiltering(
            "totalQuantity.lessThanOrEqual=" + DEFAULT_TOTAL_QUANTITY,
            "totalQuantity.lessThanOrEqual=" + SMALLER_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity is less than
        defaultMaterialRequisitionFiltering(
            "totalQuantity.lessThan=" + UPDATED_TOTAL_QUANTITY,
            "totalQuantity.lessThan=" + DEFAULT_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByTotalQuantityIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where totalQuantity is greater than
        defaultMaterialRequisitionFiltering(
            "totalQuantity.greaterThan=" + SMALLER_TOTAL_QUANTITY,
            "totalQuantity.greaterThan=" + DEFAULT_TOTAL_QUANTITY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign equals to
        defaultMaterialRequisitionFiltering(
            "userSign.equals=" + DEFAULT_USER_SIGN,
            "userSign.equals=" + UPDATED_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign in
        defaultMaterialRequisitionFiltering(
            "userSign.in=" + DEFAULT_USER_SIGN + "," + UPDATED_USER_SIGN,
            "userSign.in=" + UPDATED_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign is not null
        defaultMaterialRequisitionFiltering(
            "userSign.specified=true",
            "userSign.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "userSign.greaterThanOrEqual=" + DEFAULT_USER_SIGN,
            "userSign.greaterThanOrEqual=" + UPDATED_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign is less than or equal to
        defaultMaterialRequisitionFiltering(
            "userSign.lessThanOrEqual=" + DEFAULT_USER_SIGN,
            "userSign.lessThanOrEqual=" + SMALLER_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign is less than
        defaultMaterialRequisitionFiltering(
            "userSign.lessThan=" + UPDATED_USER_SIGN,
            "userSign.lessThan=" + DEFAULT_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUserSignIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where userSign is greater than
        defaultMaterialRequisitionFiltering(
            "userSign.greaterThan=" + SMALLER_USER_SIGN,
            "userSign.greaterThan=" + DEFAULT_USER_SIGN
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId equals to
        defaultMaterialRequisitionFiltering(
            "stationId.equals=" + DEFAULT_STATION_ID,
            "stationId.equals=" + UPDATED_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId in
        defaultMaterialRequisitionFiltering(
            "stationId.in=" + DEFAULT_STATION_ID + "," + UPDATED_STATION_ID,
            "stationId.in=" + UPDATED_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId is not null
        defaultMaterialRequisitionFiltering(
            "stationId.specified=true",
            "stationId.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "stationId.greaterThanOrEqual=" + DEFAULT_STATION_ID,
            "stationId.greaterThanOrEqual=" + UPDATED_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId is less than or equal to
        defaultMaterialRequisitionFiltering(
            "stationId.lessThanOrEqual=" + DEFAULT_STATION_ID,
            "stationId.lessThanOrEqual=" + SMALLER_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId is less than
        defaultMaterialRequisitionFiltering(
            "stationId.lessThan=" + UPDATED_STATION_ID,
            "stationId.lessThan=" + DEFAULT_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStationIdIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where stationId is greater than
        defaultMaterialRequisitionFiltering(
            "stationId.greaterThan=" + SMALLER_STATION_ID,
            "stationId.greaterThan=" + DEFAULT_STATION_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate equals to
        defaultMaterialRequisitionFiltering(
            "createDate.equals=" + DEFAULT_CREATE_DATE,
            "createDate.equals=" + UPDATED_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate in
        defaultMaterialRequisitionFiltering(
            "createDate.in=" + DEFAULT_CREATE_DATE + "," + UPDATED_CREATE_DATE,
            "createDate.in=" + UPDATED_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate is not null
        defaultMaterialRequisitionFiltering(
            "createDate.specified=true",
            "createDate.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "createDate.greaterThanOrEqual=" + DEFAULT_CREATE_DATE,
            "createDate.greaterThanOrEqual=" + UPDATED_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate is less than or equal to
        defaultMaterialRequisitionFiltering(
            "createDate.lessThanOrEqual=" + DEFAULT_CREATE_DATE,
            "createDate.lessThanOrEqual=" + SMALLER_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate is less than
        defaultMaterialRequisitionFiltering(
            "createDate.lessThan=" + UPDATED_CREATE_DATE,
            "createDate.lessThan=" + DEFAULT_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateDateIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createDate is greater than
        defaultMaterialRequisitionFiltering(
            "createDate.greaterThan=" + SMALLER_CREATE_DATE,
            "createDate.greaterThan=" + DEFAULT_CREATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs equals to
        defaultMaterialRequisitionFiltering(
            "createTs.equals=" + DEFAULT_CREATE_TS,
            "createTs.equals=" + UPDATED_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs in
        defaultMaterialRequisitionFiltering(
            "createTs.in=" + DEFAULT_CREATE_TS + "," + UPDATED_CREATE_TS,
            "createTs.in=" + UPDATED_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs is not null
        defaultMaterialRequisitionFiltering(
            "createTs.specified=true",
            "createTs.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "createTs.greaterThanOrEqual=" + DEFAULT_CREATE_TS,
            "createTs.greaterThanOrEqual=" + UPDATED_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs is less than or equal to
        defaultMaterialRequisitionFiltering(
            "createTs.lessThanOrEqual=" + DEFAULT_CREATE_TS,
            "createTs.lessThanOrEqual=" + SMALLER_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs is less than
        defaultMaterialRequisitionFiltering(
            "createTs.lessThan=" + UPDATED_CREATE_TS,
            "createTs.lessThan=" + DEFAULT_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreateTsIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createTs is greater than
        defaultMaterialRequisitionFiltering(
            "createTs.greaterThan=" + SMALLER_CREATE_TS,
            "createTs.greaterThan=" + DEFAULT_CREATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate equals to
        defaultMaterialRequisitionFiltering(
            "updateDate.equals=" + DEFAULT_UPDATE_DATE,
            "updateDate.equals=" + UPDATED_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate in
        defaultMaterialRequisitionFiltering(
            "updateDate.in=" + DEFAULT_UPDATE_DATE + "," + UPDATED_UPDATE_DATE,
            "updateDate.in=" + UPDATED_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate is not null
        defaultMaterialRequisitionFiltering(
            "updateDate.specified=true",
            "updateDate.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "updateDate.greaterThanOrEqual=" + DEFAULT_UPDATE_DATE,
            "updateDate.greaterThanOrEqual=" + UPDATED_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate is less than or equal to
        defaultMaterialRequisitionFiltering(
            "updateDate.lessThanOrEqual=" + DEFAULT_UPDATE_DATE,
            "updateDate.lessThanOrEqual=" + SMALLER_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate is less than
        defaultMaterialRequisitionFiltering(
            "updateDate.lessThan=" + UPDATED_UPDATE_DATE,
            "updateDate.lessThan=" + DEFAULT_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateDateIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateDate is greater than
        defaultMaterialRequisitionFiltering(
            "updateDate.greaterThan=" + SMALLER_UPDATE_DATE,
            "updateDate.greaterThan=" + DEFAULT_UPDATE_DATE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs equals to
        defaultMaterialRequisitionFiltering(
            "updateTs.equals=" + DEFAULT_UPDATE_TS,
            "updateTs.equals=" + UPDATED_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs in
        defaultMaterialRequisitionFiltering(
            "updateTs.in=" + DEFAULT_UPDATE_TS + "," + UPDATED_UPDATE_TS,
            "updateTs.in=" + UPDATED_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs is not null
        defaultMaterialRequisitionFiltering(
            "updateTs.specified=true",
            "updateTs.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "updateTs.greaterThanOrEqual=" + DEFAULT_UPDATE_TS,
            "updateTs.greaterThanOrEqual=" + UPDATED_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs is less than or equal to
        defaultMaterialRequisitionFiltering(
            "updateTs.lessThanOrEqual=" + DEFAULT_UPDATE_TS,
            "updateTs.lessThanOrEqual=" + SMALLER_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs is less than
        defaultMaterialRequisitionFiltering(
            "updateTs.lessThan=" + UPDATED_UPDATE_TS,
            "updateTs.lessThan=" + DEFAULT_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdateTsIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updateTs is greater than
        defaultMaterialRequisitionFiltering(
            "updateTs.greaterThan=" + SMALLER_UPDATE_TS,
            "updateTs.greaterThan=" + DEFAULT_UPDATE_TS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsBySourceIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where source equals to
        defaultMaterialRequisitionFiltering(
            "source.equals=" + DEFAULT_SOURCE,
            "source.equals=" + UPDATED_SOURCE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsBySourceIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where source in
        defaultMaterialRequisitionFiltering(
            "source.in=" + DEFAULT_SOURCE + "," + UPDATED_SOURCE,
            "source.in=" + UPDATED_SOURCE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsBySourceIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where source is not null
        defaultMaterialRequisitionFiltering(
            "source.specified=true",
            "source.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsBySourceContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where source contains
        defaultMaterialRequisitionFiltering(
            "source.contains=" + DEFAULT_SOURCE,
            "source.contains=" + UPDATED_SOURCE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsBySourceNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where source does not contain
        defaultMaterialRequisitionFiltering(
            "source.doesNotContain=" + UPDATED_SOURCE,
            "source.doesNotContain=" + DEFAULT_SOURCE
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId equals to
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.equals=" + DEFAULT_APPROVER_SCENARIO_ID,
            "approverScenarioId.equals=" + UPDATED_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId in
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.in=" +
            DEFAULT_APPROVER_SCENARIO_ID +
            "," +
            UPDATED_APPROVER_SCENARIO_ID,
            "approverScenarioId.in=" + UPDATED_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId is not null
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.specified=true",
            "approverScenarioId.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsGreaterThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId is greater than or equal to
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.greaterThanOrEqual=" +
            DEFAULT_APPROVER_SCENARIO_ID,
            "approverScenarioId.greaterThanOrEqual=" +
            UPDATED_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsLessThanOrEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId is less than or equal to
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.lessThanOrEqual=" +
            DEFAULT_APPROVER_SCENARIO_ID,
            "approverScenarioId.lessThanOrEqual=" + SMALLER_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsLessThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId is less than
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.lessThan=" + UPDATED_APPROVER_SCENARIO_ID,
            "approverScenarioId.lessThan=" + DEFAULT_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverScenarioIdIsGreaterThanSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approverScenarioId is greater than
        defaultMaterialRequisitionFiltering(
            "approverScenarioId.greaterThan=" + SMALLER_APPROVER_SCENARIO_ID,
            "approverScenarioId.greaterThan=" + DEFAULT_APPROVER_SCENARIO_ID
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approver equals to
        defaultMaterialRequisitionFiltering(
            "approver.equals=" + DEFAULT_APPROVER,
            "approver.equals=" + UPDATED_APPROVER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approver in
        defaultMaterialRequisitionFiltering(
            "approver.in=" + DEFAULT_APPROVER + "," + UPDATED_APPROVER,
            "approver.in=" + UPDATED_APPROVER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approver is not null
        defaultMaterialRequisitionFiltering(
            "approver.specified=true",
            "approver.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approver contains
        defaultMaterialRequisitionFiltering(
            "approver.contains=" + DEFAULT_APPROVER,
            "approver.contains=" + UPDATED_APPROVER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByApproverNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where approver does not contain
        defaultMaterialRequisitionFiltering(
            "approver.doesNotContain=" + UPDATED_APPROVER,
            "approver.doesNotContain=" + DEFAULT_APPROVER
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDescriptionIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where description equals to
        defaultMaterialRequisitionFiltering(
            "description.equals=" + DEFAULT_DESCRIPTION,
            "description.equals=" + UPDATED_DESCRIPTION
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDescriptionIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where description in
        defaultMaterialRequisitionFiltering(
            "description.in=" + DEFAULT_DESCRIPTION + "," + UPDATED_DESCRIPTION,
            "description.in=" + UPDATED_DESCRIPTION
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDescriptionIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where description is not null
        defaultMaterialRequisitionFiltering(
            "description.specified=true",
            "description.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDescriptionContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where description contains
        defaultMaterialRequisitionFiltering(
            "description.contains=" + DEFAULT_DESCRIPTION,
            "description.contains=" + UPDATED_DESCRIPTION
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDescriptionNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where description does not contain
        defaultMaterialRequisitionFiltering(
            "description.doesNotContain=" + UPDATED_DESCRIPTION,
            "description.doesNotContain=" + DEFAULT_DESCRIPTION
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStatusIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where status equals to
        defaultMaterialRequisitionFiltering(
            "status.equals=" + DEFAULT_STATUS,
            "status.equals=" + UPDATED_STATUS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStatusIsInShouldWork() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where status in
        defaultMaterialRequisitionFiltering(
            "status.in=" + DEFAULT_STATUS + "," + UPDATED_STATUS,
            "status.in=" + UPDATED_STATUS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStatusIsNullOrNotNull() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where status is not null
        defaultMaterialRequisitionFiltering(
            "status.specified=true",
            "status.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStatusContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where status contains
        defaultMaterialRequisitionFiltering(
            "status.contains=" + DEFAULT_STATUS,
            "status.contains=" + UPDATED_STATUS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByStatusNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where status does not contain
        defaultMaterialRequisitionFiltering(
            "status.doesNotContain=" + UPDATED_STATUS,
            "status.doesNotContain=" + DEFAULT_STATUS
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedByIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdBy equals to
        defaultMaterialRequisitionFiltering(
            "createdBy.equals=" + DEFAULT_CREATED_BY,
            "createdBy.equals=" + UPDATED_CREATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedByIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdBy in
        defaultMaterialRequisitionFiltering(
            "createdBy.in=" + DEFAULT_CREATED_BY + "," + UPDATED_CREATED_BY,
            "createdBy.in=" + UPDATED_CREATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedByIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdBy is not null
        defaultMaterialRequisitionFiltering(
            "createdBy.specified=true",
            "createdBy.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedByContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdBy contains
        defaultMaterialRequisitionFiltering(
            "createdBy.contains=" + DEFAULT_CREATED_BY,
            "createdBy.contains=" + UPDATED_CREATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedByNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdBy does not contain
        defaultMaterialRequisitionFiltering(
            "createdBy.doesNotContain=" + UPDATED_CREATED_BY,
            "createdBy.doesNotContain=" + DEFAULT_CREATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedAtIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdAt equals to
        defaultMaterialRequisitionFiltering(
            "createdAt.equals=" + DEFAULT_CREATED_AT,
            "createdAt.equals=" + UPDATED_CREATED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedAtIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdAt in
        defaultMaterialRequisitionFiltering(
            "createdAt.in=" + DEFAULT_CREATED_AT + "," + UPDATED_CREATED_AT,
            "createdAt.in=" + UPDATED_CREATED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByCreatedAtIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where createdAt is not null
        defaultMaterialRequisitionFiltering(
            "createdAt.specified=true",
            "createdAt.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedByIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedBy equals to
        defaultMaterialRequisitionFiltering(
            "updatedBy.equals=" + DEFAULT_UPDATED_BY,
            "updatedBy.equals=" + UPDATED_UPDATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedByIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedBy in
        defaultMaterialRequisitionFiltering(
            "updatedBy.in=" + DEFAULT_UPDATED_BY + "," + UPDATED_UPDATED_BY,
            "updatedBy.in=" + UPDATED_UPDATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedByIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedBy is not null
        defaultMaterialRequisitionFiltering(
            "updatedBy.specified=true",
            "updatedBy.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedByContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedBy contains
        defaultMaterialRequisitionFiltering(
            "updatedBy.contains=" + DEFAULT_UPDATED_BY,
            "updatedBy.contains=" + UPDATED_UPDATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedByNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedBy does not contain
        defaultMaterialRequisitionFiltering(
            "updatedBy.doesNotContain=" + UPDATED_UPDATED_BY,
            "updatedBy.doesNotContain=" + DEFAULT_UPDATED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedAtIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedAt equals to
        defaultMaterialRequisitionFiltering(
            "updatedAt.equals=" + DEFAULT_UPDATED_AT,
            "updatedAt.equals=" + UPDATED_UPDATED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedAtIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedAt in
        defaultMaterialRequisitionFiltering(
            "updatedAt.in=" + DEFAULT_UPDATED_AT + "," + UPDATED_UPDATED_AT,
            "updatedAt.in=" + UPDATED_UPDATED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByUpdatedAtIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where updatedAt is not null
        defaultMaterialRequisitionFiltering(
            "updatedAt.specified=true",
            "updatedAt.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedByIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedBy equals to
        defaultMaterialRequisitionFiltering(
            "deletedBy.equals=" + DEFAULT_DELETED_BY,
            "deletedBy.equals=" + UPDATED_DELETED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedByIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedBy in
        defaultMaterialRequisitionFiltering(
            "deletedBy.in=" + DEFAULT_DELETED_BY + "," + UPDATED_DELETED_BY,
            "deletedBy.in=" + UPDATED_DELETED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedByIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedBy is not null
        defaultMaterialRequisitionFiltering(
            "deletedBy.specified=true",
            "deletedBy.specified=false"
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedByContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedBy contains
        defaultMaterialRequisitionFiltering(
            "deletedBy.contains=" + DEFAULT_DELETED_BY,
            "deletedBy.contains=" + UPDATED_DELETED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedByNotContainsSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedBy does not contain
        defaultMaterialRequisitionFiltering(
            "deletedBy.doesNotContain=" + UPDATED_DELETED_BY,
            "deletedBy.doesNotContain=" + DEFAULT_DELETED_BY
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedAtIsEqualToSomething()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedAt equals to
        defaultMaterialRequisitionFiltering(
            "deletedAt.equals=" + DEFAULT_DELETED_AT,
            "deletedAt.equals=" + UPDATED_DELETED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedAtIsInShouldWork()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedAt in
        defaultMaterialRequisitionFiltering(
            "deletedAt.in=" + DEFAULT_DELETED_AT + "," + UPDATED_DELETED_AT,
            "deletedAt.in=" + UPDATED_DELETED_AT
        );
    }

    @Test
    @Transactional
    void getAllMaterialRequisitionsByDeletedAtIsNullOrNotNull()
        throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        // Get all the materialRequisitionList where deletedAt is not null
        defaultMaterialRequisitionFiltering(
            "deletedAt.specified=true",
            "deletedAt.specified=false"
        );
    }

    private void defaultMaterialRequisitionFiltering(
        String shouldBeFound,
        String shouldNotBeFound
    ) throws Exception {
        defaultMaterialRequisitionShouldBeFound(shouldBeFound);
        defaultMaterialRequisitionShouldNotBeFound(shouldNotBeFound);
    }

    /** Ban ghi mau co deletedAt, ma API mac dinh an phieu da xoa nen phai loc tuong minh. */
    private static String withDeleted(String filter) {
        return filter.contains("deletedAt.")
            ? filter
            : filter + "&deletedAt.specified=true";
    }

    /**
     * Executes the search, and checks that the default entity is returned.
     */
    private void defaultMaterialRequisitionShouldBeFound(String filter)
        throws Exception {
        restMaterialRequisitionMockMvc
            .perform(
                get(ENTITY_API_URL + "?sort=id,desc&" + withDeleted(filter))
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(
                jsonPath("$.[*].id").value(
                    hasItem(materialRequisition.getId().intValue())
                )
            )
            .andExpect(
                jsonPath("$.[*].requestCode").value(
                    hasItem(DEFAULT_REQUEST_CODE)
                )
            )
            .andExpect(
                jsonPath("$.[*].docEntry").value(hasItem(DEFAULT_DOC_ENTRY))
            )
            .andExpect(jsonPath("$.[*].docNum").value(hasItem(DEFAULT_DOC_NUM)))
            .andExpect(
                jsonPath("$.[*].docType").value(hasItem(DEFAULT_DOC_TYPE))
            )
            .andExpect(
                jsonPath("$.[*].canceled").value(hasItem(DEFAULT_CANCELED))
            )
            .andExpect(
                jsonPath("$.[*].objType").value(hasItem(DEFAULT_OBJ_TYPE))
            )
            .andExpect(
                jsonPath("$.[*].docDate").value(
                    hasItem(DEFAULT_DOC_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].docDueDate").value(
                    hasItem(DEFAULT_DOC_DUE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].taxDate").value(
                    hasItem(DEFAULT_TAX_DATE.toString())
                )
            )
            .andExpect(jsonPath("$.[*].docCur").value(hasItem(DEFAULT_DOC_CUR)))
            .andExpect(
                jsonPath("$.[*].docTotal").value(
                    hasItem(sameNumber(DEFAULT_DOC_TOTAL))
                )
            )
            .andExpect(
                jsonPath("$.[*].docTotalSy").value(
                    hasItem(sameNumber(DEFAULT_DOC_TOTAL_SY))
                )
            )
            .andExpect(
                jsonPath("$.[*].max1099").value(
                    hasItem(sameNumber(DEFAULT_MAX_1099))
                )
            )
            .andExpect(jsonPath("$.[*].ref1").value(hasItem(DEFAULT_REF_1)))
            .andExpect(
                jsonPath("$.[*].jrnlMemo").value(hasItem(DEFAULT_JRNL_MEMO))
            )
            .andExpect(
                jsonPath("$.[*].docTime").value(hasItem(DEFAULT_DOC_TIME))
            )
            .andExpect(jsonPath("$.[*].filler").value(hasItem(DEFAULT_FILLER)))
            .andExpect(
                jsonPath("$.[*].fromWhsCode").value(
                    hasItem(DEFAULT_FROM_WHS_CODE)
                )
            )
            .andExpect(
                jsonPath("$.[*].toWhsCode").value(hasItem(DEFAULT_TO_WHS_CODE))
            )
            .andExpect(
                jsonPath("$.[*].uPurNvGiao").value(
                    hasItem(DEFAULT_U_PUR_NV_GIAO)
                )
            )
            .andExpect(
                jsonPath("$.[*].uPurNvNhan").value(
                    hasItem(DEFAULT_U_PUR_NV_NHAN)
                )
            )
            .andExpect(
                jsonPath("$.[*].itemCount").value(hasItem(DEFAULT_ITEM_COUNT))
            )
            .andExpect(
                jsonPath("$.[*].totalQuantity").value(
                    hasItem(DEFAULT_TOTAL_QUANTITY)
                )
            )
            .andExpect(
                jsonPath("$.[*].userSign").value(hasItem(DEFAULT_USER_SIGN))
            )
            .andExpect(
                jsonPath("$.[*].stationId").value(hasItem(DEFAULT_STATION_ID))
            )
            .andExpect(
                jsonPath("$.[*].createDate").value(
                    hasItem(DEFAULT_CREATE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].createTs").value(hasItem(DEFAULT_CREATE_TS))
            )
            .andExpect(
                jsonPath("$.[*].updateDate").value(
                    hasItem(DEFAULT_UPDATE_DATE.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].updateTs").value(hasItem(DEFAULT_UPDATE_TS))
            )
            .andExpect(jsonPath("$.[*].source").value(hasItem(DEFAULT_SOURCE)))
            .andExpect(
                jsonPath("$.[*].approverScenarioId").value(
                    hasItem(DEFAULT_APPROVER_SCENARIO_ID)
                )
            )
            .andExpect(
                jsonPath("$.[*].approver").value(hasItem(DEFAULT_APPROVER))
            )
            .andExpect(
                jsonPath("$.[*].description").value(
                    hasItem(DEFAULT_DESCRIPTION)
                )
            )
            .andExpect(jsonPath("$.[*].status").value(hasItem(DEFAULT_STATUS)))
            .andExpect(
                jsonPath("$.[*].createdBy").value(hasItem(DEFAULT_CREATED_BY))
            )
            .andExpect(
                jsonPath("$.[*].createdAt").value(
                    hasItem(DEFAULT_CREATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].updatedBy").value(hasItem(DEFAULT_UPDATED_BY))
            )
            .andExpect(
                jsonPath("$.[*].updatedAt").value(
                    hasItem(DEFAULT_UPDATED_AT.toString())
                )
            )
            .andExpect(
                jsonPath("$.[*].deletedBy").value(hasItem(DEFAULT_DELETED_BY))
            )
            .andExpect(
                jsonPath("$.[*].deletedAt").value(
                    hasItem(DEFAULT_DELETED_AT.toString())
                )
            );

        // Check, that the count call also returns 1
        restMaterialRequisitionMockMvc
            .perform(
                get(
                    ENTITY_API_URL +
                    "/count?sort=id,desc&" +
                    withDeleted(filter)
                )
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(content().string("1"));
    }

    /**
     * Executes the search, and checks that the default entity is not returned.
     */
    private void defaultMaterialRequisitionShouldNotBeFound(String filter)
        throws Exception {
        restMaterialRequisitionMockMvc
            .perform(
                get(ENTITY_API_URL + "?sort=id,desc&" + withDeleted(filter))
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$").isArray())
            .andExpect(jsonPath("$").isEmpty());

        // Check, that the count call also returns 0
        restMaterialRequisitionMockMvc
            .perform(
                get(
                    ENTITY_API_URL +
                    "/count?sort=id,desc&" +
                    withDeleted(filter)
                )
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(content().string("0"));
    }

    @Test
    @Transactional
    void getNonExistingMaterialRequisition() throws Exception {
        // Get the materialRequisition
        restMaterialRequisitionMockMvc
            .perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void putExistingMaterialRequisition() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisition
        MaterialRequisition updatedMaterialRequisition =
            materialRequisitionRepository
                .findById(materialRequisition.getId())
                .orElseThrow();
        // Disconnect from session so that the updates on updatedMaterialRequisition are not directly saved in db
        em.detach(updatedMaterialRequisition);
        updatedMaterialRequisition
            .requestCode(UPDATED_REQUEST_CODE)
            .docEntry(UPDATED_DOC_ENTRY)
            .docNum(UPDATED_DOC_NUM)
            .docType(UPDATED_DOC_TYPE)
            .canceled(UPDATED_CANCELED)
            .objType(UPDATED_OBJ_TYPE)
            .docDate(UPDATED_DOC_DATE)
            .docDueDate(UPDATED_DOC_DUE_DATE)
            .taxDate(UPDATED_TAX_DATE)
            .docCur(UPDATED_DOC_CUR)
            .docTotal(UPDATED_DOC_TOTAL)
            .docTotalSy(UPDATED_DOC_TOTAL_SY)
            .max1099(UPDATED_MAX_1099)
            .ref1(UPDATED_REF_1)
            .jrnlMemo(UPDATED_JRNL_MEMO)
            .docTime(UPDATED_DOC_TIME)
            .filler(UPDATED_FILLER)
            .fromWhsCode(UPDATED_FROM_WHS_CODE)
            .toWhsCode(UPDATED_TO_WHS_CODE)
            .uPurNvGiao(UPDATED_U_PUR_NV_GIAO)
            .uPurNvNhan(UPDATED_U_PUR_NV_NHAN)
            .itemCount(UPDATED_ITEM_COUNT)
            .totalQuantity(UPDATED_TOTAL_QUANTITY)
            .userSign(UPDATED_USER_SIGN)
            .stationId(UPDATED_STATION_ID)
            .createDate(UPDATED_CREATE_DATE)
            .createTs(UPDATED_CREATE_TS)
            .updateDate(UPDATED_UPDATE_DATE)
            .updateTs(UPDATED_UPDATE_TS)
            .source(UPDATED_SOURCE)
            .approverScenarioId(UPDATED_APPROVER_SCENARIO_ID)
            .approver(UPDATED_APPROVER)
            .description(UPDATED_DESCRIPTION)
            .status(UPDATED_STATUS)
            .createdBy(UPDATED_CREATED_BY)
            .createdAt(UPDATED_CREATED_AT)
            .updatedBy(UPDATED_UPDATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .deletedBy(UPDATED_DELETED_BY)
            .deletedAt(UPDATED_DELETED_AT);
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(updatedMaterialRequisition);

        restMaterialRequisitionMockMvc
            .perform(
                put(ENTITY_API_URL_ID, materialRequisitionDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedMaterialRequisitionToMatchAllProperties(
            updatedMaterialRequisition
        );
    }

    @Test
    @Transactional
    void putNonExistingMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                put(ENTITY_API_URL_ID, materialRequisitionDTO.getId())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithIdMismatchMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                put(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void putWithMissingIdPathParamMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                put(ENTITY_API_URL)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void partialUpdateMaterialRequisitionWithPatch() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisition using partial update
        MaterialRequisition partialUpdatedMaterialRequisition =
            new MaterialRequisition();
        partialUpdatedMaterialRequisition.setId(materialRequisition.getId());

        partialUpdatedMaterialRequisition
            .canceled(UPDATED_CANCELED)
            .objType(UPDATED_OBJ_TYPE)
            .docDate(UPDATED_DOC_DATE)
            .docDueDate(UPDATED_DOC_DUE_DATE)
            .docCur(UPDATED_DOC_CUR)
            .docTotalSy(UPDATED_DOC_TOTAL_SY)
            .docTime(UPDATED_DOC_TIME)
            .fromWhsCode(UPDATED_FROM_WHS_CODE)
            .toWhsCode(UPDATED_TO_WHS_CODE)
            .itemCount(UPDATED_ITEM_COUNT)
            .totalQuantity(UPDATED_TOTAL_QUANTITY)
            .userSign(UPDATED_USER_SIGN)
            .stationId(UPDATED_STATION_ID)
            .createTs(UPDATED_CREATE_TS)
            .updateTs(UPDATED_UPDATE_TS)
            .source(UPDATED_SOURCE)
            .approverScenarioId(UPDATED_APPROVER_SCENARIO_ID)
            .approver(UPDATED_APPROVER)
            .description(UPDATED_DESCRIPTION)
            .createdBy(UPDATED_CREATED_BY)
            .createdAt(UPDATED_CREATED_AT)
            .updatedBy(UPDATED_UPDATED_BY);

        restMaterialRequisitionMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedMaterialRequisition.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedMaterialRequisition)
                    )
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisition in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertMaterialRequisitionUpdatableFieldsEquals(
            createUpdateProxyForBean(
                partialUpdatedMaterialRequisition,
                materialRequisition
            ),
            getPersistedMaterialRequisition(materialRequisition)
        );
    }

    @Test
    @Transactional
    void fullUpdateMaterialRequisitionWithPatch() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the materialRequisition using partial update
        MaterialRequisition partialUpdatedMaterialRequisition =
            new MaterialRequisition();
        partialUpdatedMaterialRequisition.setId(materialRequisition.getId());

        partialUpdatedMaterialRequisition
            .requestCode(UPDATED_REQUEST_CODE)
            .docEntry(UPDATED_DOC_ENTRY)
            .docNum(UPDATED_DOC_NUM)
            .docType(UPDATED_DOC_TYPE)
            .canceled(UPDATED_CANCELED)
            .objType(UPDATED_OBJ_TYPE)
            .docDate(UPDATED_DOC_DATE)
            .docDueDate(UPDATED_DOC_DUE_DATE)
            .taxDate(UPDATED_TAX_DATE)
            .docCur(UPDATED_DOC_CUR)
            .docTotal(UPDATED_DOC_TOTAL)
            .docTotalSy(UPDATED_DOC_TOTAL_SY)
            .max1099(UPDATED_MAX_1099)
            .ref1(UPDATED_REF_1)
            .jrnlMemo(UPDATED_JRNL_MEMO)
            .docTime(UPDATED_DOC_TIME)
            .filler(UPDATED_FILLER)
            .fromWhsCode(UPDATED_FROM_WHS_CODE)
            .toWhsCode(UPDATED_TO_WHS_CODE)
            .uPurNvGiao(UPDATED_U_PUR_NV_GIAO)
            .uPurNvNhan(UPDATED_U_PUR_NV_NHAN)
            .itemCount(UPDATED_ITEM_COUNT)
            .totalQuantity(UPDATED_TOTAL_QUANTITY)
            .userSign(UPDATED_USER_SIGN)
            .stationId(UPDATED_STATION_ID)
            .createDate(UPDATED_CREATE_DATE)
            .createTs(UPDATED_CREATE_TS)
            .updateDate(UPDATED_UPDATE_DATE)
            .updateTs(UPDATED_UPDATE_TS)
            .source(UPDATED_SOURCE)
            .approverScenarioId(UPDATED_APPROVER_SCENARIO_ID)
            .approver(UPDATED_APPROVER)
            .description(UPDATED_DESCRIPTION)
            .status(UPDATED_STATUS)
            .createdBy(UPDATED_CREATED_BY)
            .createdAt(UPDATED_CREATED_AT)
            .updatedBy(UPDATED_UPDATED_BY)
            .updatedAt(UPDATED_UPDATED_AT)
            .deletedBy(UPDATED_DELETED_BY)
            .deletedAt(UPDATED_DELETED_AT);

        restMaterialRequisitionMockMvc
            .perform(
                patch(
                    ENTITY_API_URL_ID,
                    partialUpdatedMaterialRequisition.getId()
                )
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(
                        om.writeValueAsBytes(partialUpdatedMaterialRequisition)
                    )
            )
            .andExpect(status().isOk());

        // Validate the MaterialRequisition in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertMaterialRequisitionUpdatableFieldsEquals(
            partialUpdatedMaterialRequisition,
            getPersistedMaterialRequisition(partialUpdatedMaterialRequisition)
        );
    }

    @Test
    @Transactional
    void patchNonExistingMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, materialRequisitionDTO.getId())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithIdMismatchMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                patch(ENTITY_API_URL_ID, longCount.incrementAndGet())
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isBadRequest());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void patchWithMissingIdPathParamMaterialRequisition() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        materialRequisition.setId(longCount.incrementAndGet());

        // Create the MaterialRequisition
        MaterialRequisitionDTO materialRequisitionDTO =
            materialRequisitionMapper.toDto(materialRequisition);

        // If url ID doesn't match entity ID, it will throw BadRequestAlertException
        restMaterialRequisitionMockMvc
            .perform(
                patch(ENTITY_API_URL)
                    .with(csrf())
                    .contentType("application/merge-patch+json")
                    .content(om.writeValueAsBytes(materialRequisitionDTO))
            )
            .andExpect(status().isMethodNotAllowed());

        // Validate the MaterialRequisition in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @Transactional
    void deleteMaterialRequisition() throws Exception {
        // Initialize the database
        materialRequisitionRepository.saveAndFlush(materialRequisition);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the materialRequisition
        restMaterialRequisitionMockMvc
            .perform(
                delete(ENTITY_API_URL_ID, materialRequisition.getId())
                    .with(csrf())
                    .accept(MediaType.APPLICATION_JSON)
            )
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    protected long getRepositoryCount() {
        return materialRequisitionRepository.count();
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

    protected MaterialRequisition getPersistedMaterialRequisition(
        MaterialRequisition materialRequisition
    ) {
        return materialRequisitionRepository
            .findById(materialRequisition.getId())
            .orElseThrow();
    }

    protected void assertPersistedMaterialRequisitionToMatchAllProperties(
        MaterialRequisition expectedMaterialRequisition
    ) {
        assertMaterialRequisitionAllPropertiesEquals(
            expectedMaterialRequisition,
            getPersistedMaterialRequisition(expectedMaterialRequisition)
        );
    }

    protected void assertPersistedMaterialRequisitionToMatchUpdatableProperties(
        MaterialRequisition expectedMaterialRequisition
    ) {
        assertMaterialRequisitionAllUpdatablePropertiesEquals(
            expectedMaterialRequisition,
            getPersistedMaterialRequisition(expectedMaterialRequisition)
        );
    }
}

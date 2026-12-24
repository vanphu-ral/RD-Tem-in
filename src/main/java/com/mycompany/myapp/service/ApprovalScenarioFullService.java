package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.ApprovalGroup;
import com.mycompany.myapp.domain.ApprovalGroupMember;
import com.mycompany.myapp.domain.ApprovalScenario;
import com.mycompany.myapp.domain.ApprovalScenarioArea;
import com.mycompany.myapp.domain.ApprovalScenarioStep;
import com.mycompany.myapp.domain.Area;
import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import com.mycompany.myapp.domain.enumeration.ApprovalScenarioStatus;
import com.mycompany.myapp.repository.ApprovalGroupMemberRepository;
import com.mycompany.myapp.repository.ApprovalGroupRepository;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.repository.ApprovalScenarioStepRepository;
import com.mycompany.myapp.repository.partner3.AreaRepository;
import com.mycompany.myapp.service.dto.ApprovalScenarioFullDTO;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Luu kich ban nguoi duyet kem toan bo kho va buoc ky trong mot transaction partner5
 * (man "Chinh sua kich ban nguoi duyet").
 */
@Service
@Transactional("partner5TransactionManager")
public class ApprovalScenarioFullService {

    private static final String ENTITY_NAME = "approvalScenario";

    private final Logger log = LoggerFactory.getLogger(
        ApprovalScenarioFullService.class
    );

    private final ApprovalScenarioRepository scenarioRepository;
    private final ApprovalScenarioAreaRepository scenarioAreaRepository;
    private final ApprovalScenarioStepRepository stepRepository;
    private final ApprovalGroupRepository groupRepository;
    private final ApprovalGroupMemberRepository memberRepository;
    /** Bang areas nam tren datasource partner3. */
    private final AreaRepository areaRepository;
    private final ApprovalSupport approvalSupport;

    public ApprovalScenarioFullService(
        ApprovalScenarioRepository scenarioRepository,
        ApprovalScenarioAreaRepository scenarioAreaRepository,
        ApprovalScenarioStepRepository stepRepository,
        ApprovalGroupRepository groupRepository,
        ApprovalGroupMemberRepository memberRepository,
        AreaRepository areaRepository,
        ApprovalSupport approvalSupport
    ) {
        this.scenarioRepository = scenarioRepository;
        this.scenarioAreaRepository = scenarioAreaRepository;
        this.stepRepository = stepRepository;
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.areaRepository = areaRepository;
        this.approvalSupport = approvalSupport;
    }

    public ApprovalScenarioFullDTO create(ApprovalScenarioFullDTO dto) {
        log.debug(
            "Request to create full ApprovalScenario : {}",
            dto.getName()
        );
        return saveTree(null, dto);
    }

    public ApprovalScenarioFullDTO update(
        Long id,
        ApprovalScenarioFullDTO dto
    ) {
        log.debug("Request to update full ApprovalScenario : {}", id);
        ApprovalScenario existing = scenarioRepository
            .findById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy kịch bản người duyệt id " + id
                )
            );
        return saveTree(existing, dto);
    }

    private ApprovalScenarioFullDTO saveTree(
        ApprovalScenario existing,
        ApprovalScenarioFullDTO dto
    ) {
        Long scenarioId = existing == null ? null : existing.getId();
        List<ApprovalScenarioFullDTO.Area> requestAreas = dto.getAreas() == null
            ? List.of()
            : dto.getAreas();

        // ---------- Kiem tra du lieu ----------
        String name = dto.getName() == null ? "" : dto.getName().trim();
        if (name.isEmpty()) {
            throw bad("Tên kịch bản không được để trống", "namerequired");
        }
        boolean nameTaken = scenarioId == null
            ? scenarioRepository.existsByName(name)
            : scenarioRepository.existsByNameAndIdNot(name, scenarioId);
        if (nameTaken) {
            throw bad("Tên kịch bản '" + name + "' đã tồn tại", "nameexists");
        }

        Set<Long> areaIds = new HashSet<>();
        Set<Long> groupIds = new HashSet<>();
        for (ApprovalScenarioFullDTO.Area a : requestAreas) {
            if (a.getAreaId() == null) {
                throw bad("Có dòng kho chưa chọn kho", "arearequired");
            }
            if (a.getApplyAs() == null) {
                throw bad(
                    "Có dòng kho chưa chọn áp dụng khi là kho nhận hay kho xuất",
                    "applyasrequired"
                );
            }
            areaIds.add(a.getAreaId());
            if (a.getSteps() != null) {
                a
                    .getSteps()
                    .stream()
                    .map(ApprovalScenarioFullDTO.Step::getApprovalGroupId)
                    .filter(Objects::nonNull)
                    .forEach(groupIds::add);
            }
        }

        Map<Long, Area> areaInfo = areaRepository
            .findAllById(areaIds)
            .stream()
            .collect(Collectors.toMap(Area::getId, Function.identity()));
        Map<Long, ApprovalGroup> groups = groupRepository
            .findAllById(groupIds)
            .stream()
            .collect(
                Collectors.toMap(ApprovalGroup::getId, Function.identity())
            );
        Map<Long, Map<String, ApprovalGroupMember>> membersByGroup =
            new HashMap<>();
        if (!groupIds.isEmpty()) {
            for (ApprovalGroupMember m : memberRepository.findByApprovalGroupIdIn(
                groupIds
            )) {
                membersByGroup
                    .computeIfAbsent(m.getApprovalGroup().getId(), k ->
                        new HashMap<>()
                    )
                    .put(m.getUserId(), m);
            }
        }

        Map<String, ApprovalScenarioFullDTO.Area> requestByKey =
            new LinkedHashMap<>();
        for (ApprovalScenarioFullDTO.Area a : requestAreas) {
            String label = areaLabel(a.getAreaId(), a.getApplyAs(), areaInfo);
            if (!areaInfo.containsKey(a.getAreaId())) {
                throw bad(
                    "Kho id " + a.getAreaId() + " không tồn tại",
                    "areanotfound"
                );
            }
            if (
                requestByKey.putIfAbsent(
                    key(a.getAreaId(), a.getApplyAs()),
                    a
                ) !=
                null
            ) {
                throw bad(label + " bị lặp trong kịch bản", "areaduplicated");
            }
            scenarioAreaRepository
                .findFirstByAreaIdAndApplyAsAndApprovalScenarioIdNot(
                    a.getAreaId(),
                    a.getApplyAs(),
                    ApprovalSupport.idOrNone(scenarioId)
                )
                .ifPresent(other -> {
                    throw ApprovalSupport.conflict(
                        label +
                        " đã thuộc kịch bản '" +
                        other.getApprovalScenario().getName() +
                        "'"
                    );
                });

            List<ApprovalScenarioFullDTO.Step> steps = a.getSteps() == null
                ? List.of()
                : a.getSteps();
            if (steps.isEmpty()) {
                throw bad(label + " chưa có nhóm ký duyệt", "stepsrequired");
            }
            Set<Long> groupsInArea = new HashSet<>();
            for (ApprovalScenarioFullDTO.Step s : steps) {
                ApprovalGroup group = s.getApprovalGroupId() == null
                    ? null
                    : groups.get(s.getApprovalGroupId());
                if (group == null) {
                    throw bad(
                        label +
                        ": nhóm ký duyệt id " +
                        s.getApprovalGroupId() +
                        " không tồn tại",
                        "groupnotfound"
                    );
                }
                if (!groupsInArea.add(group.getId())) {
                    throw bad(
                        label + ": nhóm '" + group.getName() + "' bị lặp",
                        "groupduplicated"
                    );
                }
                String approver = s.getApproverUserId() == null
                    ? ""
                    : s.getApproverUserId().trim();
                if (approver.isEmpty()) {
                    throw bad(
                        label +
                        ": nhóm '" +
                        group.getName() +
                        "' chưa chọn người được duyệt",
                        "approverrequired"
                    );
                }
                if (
                    !membersByGroup
                        .getOrDefault(group.getId(), Map.of())
                        .containsKey(approver)
                ) {
                    throw bad(
                        label +
                        ": user " +
                        approver +
                        " không phải thành viên của nhóm '" +
                        group.getName() +
                        "'",
                        "approvernotmember"
                    );
                }
            }
        }

        // ---------- Luu kich ban ----------
        ApprovalScenario scenario = existing == null
            ? new ApprovalScenario()
            : existing;
        scenario.setName(name);
        if (dto.getStatus() != null) {
            scenario.setStatus(dto.getStatus());
        } else if (scenario.getStatus() == null) {
            scenario.setStatus(ApprovalScenarioStatus.ACTIVE);
        }
        if (existing == null) {
            scenario.setCreatedAt(approvalSupport.now());
            scenario.setCreatedBy(approvalSupport.currentUser());
        } else {
            scenario.setUpdatedAt(approvalSupport.now());
            scenario.setUpdatedBy(approvalSupport.currentUser());
        }
        scenario = scenarioRepository.save(scenario);

        // ---------- Xoa kho khong con trong request (buoc ky duoc DB xoa theo) ----------
        Map<String, ApprovalScenarioArea> existingByKey = new HashMap<>();
        if (scenarioId != null) {
            for (ApprovalScenarioArea area : scenarioAreaRepository.findByApprovalScenarioId(
                scenarioId
            )) {
                String k = key(area.getAreaId(), area.getApplyAs());
                if (requestByKey.containsKey(k)) {
                    existingByKey.put(k, area);
                } else {
                    scenarioAreaRepository.delete(area);
                }
            }
            scenarioAreaRepository.flush();
        }

        // ---------- Them / giu kho, ghi lai buoc ky theo thu tu moi ----------
        List<SavedArea> saved = new ArrayList<>();
        for (Map.Entry<
            String,
            ApprovalScenarioFullDTO.Area
        > entry : requestByKey.entrySet()) {
            ApprovalScenarioFullDTO.Area a = entry.getValue();
            ApprovalScenarioArea area = existingByKey.get(entry.getKey());
            if (area == null) {
                area = new ApprovalScenarioArea()
                    .areaId(a.getAreaId())
                    .applyAs(a.getApplyAs())
                    .approvalScenario(scenario);
                area = scenarioAreaRepository.save(area);
            } else {
                // Xoa het buoc cu roi chen lai de khong vuong UNIQUE(area, step_order) khi doi thu tu
                stepRepository.deleteByAreaId(area.getId());
            }

            List<ApprovalScenarioStep> steps = new ArrayList<>();
            int order = 1;
            for (ApprovalScenarioFullDTO.Step s : a.getSteps()) {
                ApprovalGroup group = groups.get(s.getApprovalGroupId());
                String approver = s.getApproverUserId().trim();
                String approverName = s.getApproverUserName();
                if (approverName == null || approverName.isBlank()) {
                    approverName = membersByGroup
                        .get(group.getId())
                        .get(approver)
                        .getUserName();
                }
                ApprovalScenarioStep step = new ApprovalScenarioStep()
                    .stepOrder(order++)
                    .approvalGroup(group)
                    .approvalScenarioArea(area)
                    .approverUserId(approver)
                    .approverUserName(approverName);
                steps.add(stepRepository.save(step));
            }
            saved.add(new SavedArea(area, steps));
        }
        stepRepository.flush();

        return toDto(scenario, saved, areaInfo);
    }

    private ApprovalScenarioFullDTO toDto(
        ApprovalScenario scenario,
        List<SavedArea> saved,
        Map<Long, Area> areaInfo
    ) {
        ApprovalScenarioFullDTO dto = new ApprovalScenarioFullDTO();
        dto.setId(scenario.getId());
        dto.setName(scenario.getName());
        dto.setStatus(scenario.getStatus());
        dto.setCreatedAt(scenario.getCreatedAt());
        dto.setCreatedBy(scenario.getCreatedBy());
        dto.setUpdatedAt(scenario.getUpdatedAt());
        dto.setUpdatedBy(scenario.getUpdatedBy());
        List<ApprovalScenarioFullDTO.Area> areas = new ArrayList<>();
        for (SavedArea sa : saved) {
            ApprovalScenarioFullDTO.Area a = new ApprovalScenarioFullDTO.Area();
            a.setId(sa.area.getId());
            a.setAreaId(sa.area.getAreaId());
            a.setApplyAs(sa.area.getApplyAs());
            Area info = areaInfo.get(sa.area.getAreaId());
            if (info != null) {
                a.setAreaCode(info.getCode());
                a.setAreaName(info.getName());
            }
            List<ApprovalScenarioFullDTO.Step> steps = new ArrayList<>();
            for (ApprovalScenarioStep step : sa.steps) {
                ApprovalScenarioFullDTO.Step s =
                    new ApprovalScenarioFullDTO.Step();
                s.setId(step.getId());
                s.setStepOrder(step.getStepOrder());
                s.setApprovalGroupId(step.getApprovalGroup().getId());
                s.setApprovalGroupName(step.getApprovalGroup().getName());
                s.setPrintTitle(step.getApprovalGroup().getPrintTitle());
                s.setApproverUserId(step.getApproverUserId());
                s.setApproverUserName(step.getApproverUserName());
                steps.add(s);
            }
            a.setSteps(steps);
            areas.add(a);
        }
        dto.setAreas(areas);
        return dto;
    }

    private static String key(Long areaId, ApprovalApplyAs applyAs) {
        return areaId + "|" + applyAs;
    }

    private static String areaLabel(
        Long areaId,
        ApprovalApplyAs applyAs,
        Map<Long, Area> areaInfo
    ) {
        Area info = areaInfo.get(areaId);
        String name = info == null
            ? "id " + areaId
            : info.getCode() + " - " + info.getName();
        return (
            "Kho " + name + " (" + ApprovalSupport.applyAsLabel(applyAs) + ")"
        );
    }

    private static RuntimeException bad(String message, String errorKey) {
        return ApprovalSupport.badRequest(message, ENTITY_NAME, errorKey);
    }

    private static final class SavedArea {

        private final ApprovalScenarioArea area;
        private final List<ApprovalScenarioStep> steps;

        private SavedArea(
            ApprovalScenarioArea area,
            List<ApprovalScenarioStep> steps
        ) {
            this.area = area;
            this.steps = steps;
        }
    }
}

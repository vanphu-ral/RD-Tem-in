package com.mycompany.myapp.service;

import com.mycompany.myapp.domain.enumeration.ApprovalApplyAs;
import com.mycompany.myapp.repository.ApprovalScenarioAreaRepository;
import com.mycompany.myapp.repository.ApprovalScenarioRepository;
import com.mycompany.myapp.security.SecurityUtils;
import com.mycompany.myapp.web.rest.errors.BadRequestAlertException;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Tien ich dung chung cho cac service cau hinh nhom ky duyet / kich ban nguoi duyet (datasource partner5).
 */
@Component
public class ApprovalSupport {

    /** Gia tri ghi vao created_by / updated_by khi khong xac dinh duoc user dang nhap. */
    public static final String SYSTEM_USER = "system";

    private final ApprovalScenarioRepository approvalScenarioRepository;
    private final ApprovalScenarioAreaRepository approvalScenarioAreaRepository;

    public ApprovalSupport(
        ApprovalScenarioRepository approvalScenarioRepository,
        ApprovalScenarioAreaRepository approvalScenarioAreaRepository
    ) {
        this.approvalScenarioRepository = approvalScenarioRepository;
        this.approvalScenarioAreaRepository = approvalScenarioAreaRepository;
    }

    public String currentUser() {
        return SecurityUtils.getCurrentUserLogin()
            .filter(login -> !login.isBlank() && !"anonymousUser".equals(login))
            .orElse(SYSTEM_USER);
    }

    public Instant now() {
        return Instant.now();
    }

    /** Ghi nhan kich ban vua duoc sua (cot "Cap nhat" o man danh sach kich ban). Goi trong transaction partner5. */
    public void touchScenario(Long scenarioId) {
        if (scenarioId == null) {
            return;
        }
        approvalScenarioRepository
            .findById(scenarioId)
            .ifPresent(scenario -> {
                scenario.setUpdatedAt(now());
                scenario.setUpdatedBy(currentUser());
            });
    }

    /** Nhu {@link #touchScenario(Long)} nhung tim kich ban tu id cua ban ghi approval_scenario_area. */
    public void touchScenarioByAreaId(Long approvalScenarioAreaId) {
        if (approvalScenarioAreaId == null) {
            return;
        }
        approvalScenarioAreaRepository
            .findById(approvalScenarioAreaId)
            .ifPresent(area -> {
                if (area.getApprovalScenario() != null) {
                    touchScenario(area.getApprovalScenario().getId());
                }
            });
    }

    public static String applyAsLabel(ApprovalApplyAs applyAs) {
        if (applyAs == null) {
            return "";
        }
        return applyAs == ApprovalApplyAs.EXPORT ? "kho xuất" : "kho nhận";
    }

    /** areaId cua kich ban = ma kho ERP dang so (5 -> "05"), khong phai id bang areas. */
    public static String whsCode(Long areaId) {
        return String.format("%02d", areaId);
    }

    public static BadRequestAlertException badRequest(
        String message,
        String entityName,
        String errorKey
    ) {
        return new BadRequestAlertException(message, entityName, errorKey);
    }

    public static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    /** Thay cho id null khi dung cac truy van "...AndIdNot" luc tao moi. */
    public static Long idOrNone(Long id) {
        return id == null ? -1L : id;
    }
}

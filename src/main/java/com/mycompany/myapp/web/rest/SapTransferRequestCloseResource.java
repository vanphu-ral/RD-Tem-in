package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.service.SapTransferRequestCloseService;
import java.security.Principal;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Đóng phiếu yêu cầu chuyển kho SAP khi người dùng hoàn thành đề nghị.
 */
@RestController
@RequestMapping("/api")
public class SapTransferRequestCloseResource {

    private final SapTransferRequestCloseService closeService;

    public SapTransferRequestCloseResource(
        SapTransferRequestCloseService closeService
    ) {
        this.closeService = closeService;
    }

    /** 200 = SAP đã đóng; 502 + message = SAP lỗi / không phản hồi */
    @PostMapping("/sap/inventory-transfer-request-close/{docEntry}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> close(
        @PathVariable long docEntry,
        Principal principal
    ) {
        String error = closeService.close(docEntry, principal.getName());
        if (error != null) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(
                Map.of("success", false, "message", error)
            );
        }
        return ResponseEntity.ok(Map.of("success", true));
    }
}

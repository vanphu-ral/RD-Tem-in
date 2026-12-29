package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.security.oauth2.OidcTokenRefreshService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.HttpStatusCodeException;

/**
 * FE đổi refresh_token → access_token mới (không cần session cookie BE).
 */
@RestController
public class OidcRefreshResource {

    private final OidcTokenRefreshService refreshService;

    public OidcRefreshResource(OidcTokenRefreshService refreshService) {
        this.refreshService = refreshService;
    }

    @PostMapping("/api/auth/refresh")
    public ResponseEntity<?> refresh(@RequestBody Map<String, String> body) {
        String refreshToken = body != null ? body.get("refresh_token") : null;
        if (!StringUtils.hasText(refreshToken)) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "refresh_token_required")
            );
        }
        try {
            return ResponseEntity.ok(refreshService.refresh(refreshToken));
        } catch (HttpStatusCodeException e) {
            int status = e.getStatusCode().value();
            if (status == 400 || status == 401) {
                return ResponseEntity.status(401).body(
                    Map.of(
                        "error",
                        "refresh_failed",
                        "message",
                        "Refresh token hết hạn hoặc không hợp lệ"
                    )
                );
            }
            return ResponseEntity.status(502).body(
                Map.of(
                    "error",
                    "keycloak_refresh_error",
                    "status",
                    String.valueOf(status)
                )
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", e.getMessage())
            );
        } catch (Exception e) {
            return ResponseEntity.status(502).body(
                Map.of(
                    "error",
                    "refresh_unavailable",
                    "message",
                    e.getMessage() != null ? e.getMessage() : "error"
                )
            );
        }
    }
}

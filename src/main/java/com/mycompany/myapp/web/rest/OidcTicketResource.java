package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.security.oauth2.OidcLoginTicketStore;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Đổi ticket OIDC (ngắn) lấy access/id/refresh token — path /api/auth/* được gateway bỏ qua Bearer.
 */
@RestController
public class OidcTicketResource {

    private final OidcLoginTicketStore ticketStore;

    public OidcTicketResource(OidcLoginTicketStore ticketStore) {
        this.ticketStore = ticketStore;
    }

    @GetMapping("/api/auth/oidc-ticket")
    public ResponseEntity<?> exchange(@RequestParam("ticket") String ticket) {
        return ticketStore
            .take(ticket)
            .map(p -> {
                Map<String, String> body = new LinkedHashMap<>();
                body.put("access_token", p.accessToken);
                body.put("id_token", p.idToken != null ? p.idToken : "");
                body.put(
                    "refresh_token",
                    p.refreshToken != null ? p.refreshToken : ""
                );
                return ResponseEntity.ok(body);
            })
            .orElseGet(() ->
                ResponseEntity.status(410).body(
                    Map.of("error", "ticket_invalid_or_expired")
                )
            );
    }
}

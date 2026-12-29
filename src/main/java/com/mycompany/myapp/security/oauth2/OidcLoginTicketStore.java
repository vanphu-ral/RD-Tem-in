package com.mycompany.myapp.security.oauth2;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/**
 * Ticket một lần sau OIDC — tránh nhét JWT vào Location (nginx: upstream sent too big header → 502).
 */
@Service
public class OidcLoginTicketStore {

    private static final long TTL_SECONDS = 120;

    public static final class TicketPayload {

        public final String accessToken;
        public final String idToken;
        public final String refreshToken;
        public final Instant expiresAt;

        public TicketPayload(
            String accessToken,
            String idToken,
            String refreshToken,
            Instant expiresAt
        ) {
            this.accessToken = accessToken;
            this.idToken = idToken;
            this.refreshToken = refreshToken;
            this.expiresAt = expiresAt;
        }
    }

    private final Map<String, TicketPayload> tickets =
        new ConcurrentHashMap<>();

    public String put(String accessToken, String idToken, String refreshToken) {
        purgeExpired();
        String ticket = UUID.randomUUID().toString().replace("-", "");
        tickets.put(
            ticket,
            new TicketPayload(
                accessToken,
                idToken,
                refreshToken,
                Instant.now().plusSeconds(TTL_SECONDS)
            )
        );
        return ticket;
    }

    /** Consume one-time. */
    public Optional<TicketPayload> take(String ticket) {
        if (ticket == null || ticket.isBlank()) {
            return Optional.empty();
        }
        TicketPayload payload = tickets.remove(ticket.trim());
        if (payload == null) {
            return Optional.empty();
        }
        if (payload.expiresAt.isBefore(Instant.now())) {
            return Optional.empty();
        }
        return Optional.of(payload);
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        tickets.entrySet().removeIf(e -> e.getValue().expiresAt.isBefore(now));
    }
}

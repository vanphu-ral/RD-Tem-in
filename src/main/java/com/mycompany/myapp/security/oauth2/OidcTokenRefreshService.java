package com.mycompany.myapp.security.oauth2;

import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

/**
 * Đổi refresh_token Keycloak → access_token mới (client của registration "oidc").
 */
@Service
public class OidcTokenRefreshService {

    private static final Logger LOG = LoggerFactory.getLogger(
        OidcTokenRefreshService.class
    );

    private final ClientRegistrationRepository clientRegistrationRepository;
    private final RestTemplate restTemplate;

    public OidcTokenRefreshService(
        ClientRegistrationRepository clientRegistrationRepository,
        RestTemplate restTemplate
    ) {
        this.clientRegistrationRepository = clientRegistrationRepository;
        this.restTemplate = restTemplate;
    }

    /** Huỷ phiên SSO từ BE, trình duyệt không phải mở địa chỉ nội bộ của Keycloak. */
    public void logout(String refreshToken) {
        ClientRegistration registration =
            clientRegistrationRepository.findByRegistrationId("oidc");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", registration.getClientId());
        if (StringUtils.hasText(registration.getClientSecret())) {
            form.add("client_secret", registration.getClientSecret());
        }
        form.add("refresh_token", refreshToken.trim());
        restTemplate.postForEntity(
            registration.getProviderDetails().getIssuerUri() +
            "/protocol/openid-connect/logout",
            new HttpEntity<>(form, headers),
            Void.class
        );
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> refresh(String refreshToken) {
        if (!StringUtils.hasText(refreshToken)) {
            throw new IllegalArgumentException("refresh_token required");
        }
        ClientRegistration registration =
            clientRegistrationRepository.findByRegistrationId("oidc");
        if (registration == null) {
            throw new IllegalStateException(
                "OAuth2 client registration 'oidc' not found"
            );
        }
        String tokenUri = registration.getProviderDetails().getTokenUri();
        if (!StringUtils.hasText(tokenUri)) {
            throw new IllegalStateException(
                "token_uri missing for oidc provider"
            );
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "refresh_token");
        form.add("client_id", registration.getClientId());
        if (StringUtils.hasText(registration.getClientSecret())) {
            form.add("client_secret", registration.getClientSecret());
        }
        form.add("refresh_token", refreshToken.trim());

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(
                tokenUri,
                new HttpEntity<>(form, headers),
                Map.class
            );
            Map<String, Object> body = response.getBody();
            if (body == null || body.get("access_token") == null) {
                throw new IllegalStateException(
                    "Keycloak refresh response missing access_token"
                );
            }
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("access_token", body.get("access_token"));
            if (body.get("id_token") != null) {
                out.put("id_token", body.get("id_token"));
            }
            // Keycloak có thể xoay refresh_token
            Object nextRefresh = body.get("refresh_token");
            out.put(
                "refresh_token",
                nextRefresh != null ? nextRefresh : refreshToken.trim()
            );
            if (body.get("expires_in") != null) {
                out.put("expires_in", body.get("expires_in"));
            }
            return out;
        } catch (HttpStatusCodeException e) {
            LOG.warn(
                "Keycloak refresh failed HTTP {}: {}",
                e.getStatusCode().value(),
                e.getResponseBodyAsString()
            );
            throw e;
        }
    }
}

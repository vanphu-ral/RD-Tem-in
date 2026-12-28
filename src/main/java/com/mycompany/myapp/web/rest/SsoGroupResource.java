package com.mycompany.myapp.web.rest;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

/**
 * Group SSO (Keycloak) lay tu Planning bang token cua nguoi dang nhap. BE goi ho vi trinh duyet goi thang
 * bi chan CORS (gateway va Planning cung them Access-Control-Allow-Origin, Planning khong cho origin cua Tem-in).
 */
@RestController
@RequestMapping("/api/sso/groups")
public class SsoGroupResource {

    private final Logger log = LoggerFactory.getLogger(SsoGroupResource.class);

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public SsoGroupResource(
        RestTemplate restTemplate,
        @Value(
            "${application.planning-keycloak-url:http://192.168.68.110:9008/planning/services/keycloak}"
        ) String baseUrl
    ) {
        this.restTemplate = restTemplate;
        this.baseUrl = baseUrl;
    }

    @GetMapping
    public JsonNode getGroups(
        @RegisteredOAuth2AuthorizedClient("oidc") OAuth2AuthorizedClient client
    ) {
        return get(client, "/getGroups");
    }

    @GetMapping("/{groupId}/members")
    public JsonNode getMembers(
        @PathVariable String groupId,
        @RegisteredOAuth2AuthorizedClient("oidc") OAuth2AuthorizedClient client
    ) {
        return get(client, "/getGroupMembers?groupId={groupId}", groupId);
    }

    private JsonNode get(
        OAuth2AuthorizedClient client,
        String path,
        Object... params
    ) {
        HttpHeaders headers = new HttpHeaders();
        // Khong ghi ro thi RestTemplate nhan ca XML, Planning tra XML -> mang bi boc trong "item"
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.setBearerAuth(client.getAccessToken().getTokenValue());
        try {
            return restTemplate
                .exchange(
                    baseUrl + path,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    JsonNode.class,
                    params
                )
                .getBody();
        } catch (
            HttpClientErrorException.Unauthorized
            | HttpClientErrorException.Forbidden e
        ) {
            log.warn("Planning tu choi {}: {}", path, e.getMessage());
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Tài khoản không có quyền xem group SSO"
            );
        } catch (RestClientException e) {
            log.warn("Loi goi Planning {}: {}", path, e.getMessage());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Không lấy được group SSO từ Planning"
            );
        }
    }
}

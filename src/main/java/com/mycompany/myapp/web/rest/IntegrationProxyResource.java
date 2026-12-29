package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.config.ApplicationProperties;
import java.net.URI;
import javax.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * API nội bộ BE gọi hộ FE public: trang FE chạy HTTPS nên trình duyệt chặn gọi thẳng http://192.168.x.x.
 */
@RestController
@RequestMapping("/api/integrations")
@PreAuthorize("isAuthenticated()")
public class IntegrationProxyResource {

    private static final Logger log = LoggerFactory.getLogger(
        IntegrationProxyResource.class
    );

    private static final String TEM_IN_INFO_PATH =
        "/api/integrations/tem-in-info";

    private final ApplicationProperties.Integration config;
    private final RestTemplate restTemplate;

    public IntegrationProxyResource(
        ApplicationProperties applicationProperties,
        RestTemplateBuilder restTemplateBuilder
    ) {
        this.config = applicationProperties.getIntegration();
        this.restTemplate = restTemplateBuilder
            .setConnectTimeout(java.time.Duration.ofSeconds(5))
            .setReadTimeout(java.time.Duration.ofSeconds(30))
            .build();
    }

    /** Danh sách user Keycloak — chuyển tiếp Bearer của người đăng nhập, không dùng user/pass cố định. */
    @GetMapping("/keycloak/users")
    public ResponseEntity<String> keycloakUsers(
        @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
        @RequestParam(defaultValue = "") String search,
        @RequestParam(defaultValue = "100") int max
    ) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, authorization);
        URI uri = UriComponentsBuilder.fromHttpUrl(config.getKeycloakUsersUrl())
            .queryParam("search", "{search}")
            .queryParam("max", "{max}")
            .encode()
            .buildAndExpand(search, max)
            .toUri();
        return get("keycloak/users", uri, headers);
    }

    /** Group SSO lấy từ Planning — chuyển tiếp Bearer của người đăng nhập. */
    @GetMapping("/keycloak/groups")
    public ResponseEntity<String> keycloakGroups(
        @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization
    ) {
        URI uri = URI.create(config.getPlanningKeycloakUrl() + "/getGroups");
        return get("keycloak/groups", uri, planningHeaders(authorization));
    }

    /** User của 1 group SSO. */
    @GetMapping("/keycloak/groups/{groupId}/members")
    public ResponseEntity<String> keycloakGroupMembers(
        @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
        @PathVariable String groupId
    ) {
        URI uri = UriComponentsBuilder.fromHttpUrl(
            config.getPlanningKeycloakUrl() + "/getGroupMembers"
        )
            .queryParam("groupId", "{groupId}")
            .encode()
            .buildAndExpand(groupId)
            .toUri();
        return get(
            "keycloak/groups/members",
            uri,
            planningHeaders(authorization)
        );
    }

    /** BOM chính thức QMS theo mã TP/BTP + version. */
    @GetMapping("/qms/bom-details")
    public ResponseEntity<String> qmsBomDetails(
        @RequestParam("production_no") String productionNo,
        @RequestParam(defaultValue = "") String version
    ) {
        HttpHeaders headers = new HttpHeaders();
        URI uri = UriComponentsBuilder.fromHttpUrl(config.getQmsBomDetailsUrl())
            .queryParam("production_no", "{no}")
            .queryParam("version", "{version}")
            .encode()
            .buildAndExpand(productionNo, version)
            .toUri();
        return get("qms/bom-details", uri, headers);
    }

    /** tem-in-info: phiếu OWTQ (SAP), Work Order, DNLNVL Planning — giữ nguyên đường dẫn con và tham số. */
    @GetMapping(
        {
            "/tem-in-info/owtq",
            "/tem-in-info/owtq/{docEntry}",
            "/tem-in-info/work-orders/{woId}",
            "/tem-in-info/planning-work-orders",
            "/tem-in-info/dnlnvl/full",
        }
    )
    public ResponseEntity<String> temInInfo(HttpServletRequest request) {
        // Qua gateway URI có thêm tiền tố route nên chỉ lấy phần sau TEM_IN_INFO_PATH
        String uri = request.getRequestURI();
        String path = uri.substring(
            uri.indexOf(TEM_IN_INFO_PATH) + TEM_IN_INFO_PATH.length()
        );
        String query = request.getQueryString();
        return get(
            "tem-in-info",
            URI.create(
                config.getTemInInfoUrl() +
                path +
                (query == null ? "" : "?" + query)
            ),
            new HttpHeaders()
        );
    }

    /** Không ghi rõ Accept thì Planning có thể trả XML */
    private static HttpHeaders planningHeaders(String authorization) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, authorization);
        headers.setAccept(java.util.List.of(MediaType.APPLICATION_JSON));
        return headers;
    }

    private ResponseEntity<String> get(
        String name,
        URI uri,
        HttpHeaders headers
    ) {
        try {
            String body = restTemplate
                .exchange(
                    uri,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    String.class
                )
                .getBody();
            return json(HttpStatus.OK, body);
        } catch (HttpStatusCodeException ex) {
            int status = ex.getRawStatusCode();
            log.warn(
                "[integration] {} → HTTP {}: {}",
                name,
                status,
                ex.getResponseBodyAsString()
            );
            // 401/403 của hệ thống kia không được trả nguyên: FE sẽ hiểu là hết phiên đăng nhập
            return status == 401 || status == 403 || status >= 500
                ? error(name + " từ chối / lỗi (HTTP " + status + ")")
                : json(ex.getStatusCode(), ex.getResponseBodyAsString());
        } catch (RestClientException ex) {
            log.error("[integration] {} failed: {}", name, ex.getMessage());
            return error("Không kết nối được " + name);
        }
    }

    private static ResponseEntity<String> error(String message) {
        return json(
            HttpStatus.BAD_GATEWAY,
            "{\"message\":\"" + message + "\"}"
        );
    }

    private static ResponseEntity<String> json(HttpStatus status, String body) {
        return ResponseEntity.status(status)
            .contentType(
                new MediaType(
                    "application",
                    "json",
                    java.nio.charset.StandardCharsets.UTF_8
                )
            )
            .body(body);
    }
}

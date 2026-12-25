package com.mycompany.myapp.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.myapp.config.ApplicationProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

/**
 * Đóng phiếu yêu cầu chuyển kho (OWTQ) bên SAP — FE gọi BE, BE forward (API SAP không có CORS).
 */
@Service
public class SapTransferRequestCloseService {

    private static final Logger log = LoggerFactory.getLogger(
        SapTransferRequestCloseService.class
    );

    private static final int CONNECT_TIMEOUT_MS = 5000;
    private static final int READ_TIMEOUT_MS = 60000;

    private final ApplicationProperties applicationProperties;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    public SapTransferRequestCloseService(
        ApplicationProperties applicationProperties,
        ObjectMapper objectMapper
    ) {
        this.applicationProperties = applicationProperties;
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory =
            new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        factory.setReadTimeout(READ_TIMEOUT_MS);
        this.restTemplate = new RestTemplate(factory);
    }

    /** @return null nếu SAP đóng thành công, ngược lại là nội dung lỗi */
    public String close(long docEntry, String user) {
        String url =
            applicationProperties.getSap().getTransferRequestCloseUrl() +
            "/" +
            docEntry;
        try {
            ResponseEntity<String> response = restTemplate.postForEntity(
                url,
                null,
                String.class
            );
            String body = response.getBody();
            log.info(
                "[sap-close] OWTQ {} by {} → HTTP {}: {}",
                docEntry,
                user,
                response.getStatusCodeValue(),
                body
            );
            JsonNode json = parse(body);
            // HTTP 2xx nhưng success=false vẫn là lỗi nghiệp vụ
            return json != null &&
                json.has("success") &&
                !json.get("success").asBoolean()
                ? messageOf(json, body)
                : null;
        } catch (HttpStatusCodeException ex) {
            String body = ex.getResponseBodyAsString();
            log.error(
                "[sap-close] OWTQ {} by {} → HTTP {}: {}",
                docEntry,
                user,
                ex.getRawStatusCode(),
                body
            );
            return messageOf(parse(body), body);
        } catch (RestClientException ex) {
            log.error(
                "[sap-close] OWTQ {} by {} failed: {}",
                docEntry,
                user,
                ex.getMessage(),
                ex
            );
            return "Không nhận được phản hồi từ SAP";
        }
    }

    private JsonNode parse(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(body);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private static String messageOf(JsonNode json, String body) {
        if (json != null && json.hasNonNull("message")) {
            return json.get("message").asText();
        }
        return body == null || body.isBlank() ? "SAP báo lỗi" : body;
    }
}

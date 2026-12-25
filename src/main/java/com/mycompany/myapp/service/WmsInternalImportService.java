package com.mycompany.myapp.service;

import com.mycompany.myapp.config.ApplicationProperties;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

/**
 * Chuyển tiếp nguyên vẹn yêu cầu nhập kho nội bộ sang WMS
 * ({@code application.wms.internal-import-url}).
 */
@Service
public class WmsInternalImportService {

    private static final Logger LOG = LoggerFactory.getLogger(
        WmsInternalImportService.class
    );

    private final String targetUrl;
    private final RestTemplate restTemplate;

    public WmsInternalImportService(
        ApplicationProperties applicationProperties
    ) {
        ApplicationProperties.Wms config = applicationProperties.getWms();
        this.targetUrl = config.getInternalImportUrl();
        SimpleClientHttpRequestFactory factory =
            new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(config.getConnectTimeoutMs());
        factory.setReadTimeout(config.getReadTimeoutMs());
        // Tắt streaming để đọc được phản hồi 401 của WMS
        factory.setOutputStreaming(false);
        this.restTemplate = new RestTemplate(factory);
    }

    /** Gửi body nguyên bản (byte), trả lại đúng status / body của WMS */
    public ResponseEntity<byte[]> forward(byte[] body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        try {
            ResponseEntity<byte[]> response = restTemplate.postForEntity(
                targetUrl,
                new HttpEntity<>(body, headers),
                byte[].class
            );
            LOG.info(
                "Chuyển tiếp yêu cầu nhập kho sang WMS → HTTP {}",
                response.getStatusCodeValue()
            );
            return relay(
                response.getStatusCodeValue(),
                response.getHeaders(),
                response.getBody()
            );
        } catch (RestClientResponseException ex) {
            LOG.error(
                "WMS từ chối yêu cầu nhập kho → HTTP {}: {}",
                ex.getRawStatusCode(),
                ex.getResponseBodyAsString()
            );
            return relay(
                ex.getRawStatusCode(),
                ex.getResponseHeaders(),
                ex.getResponseBodyAsByteArray()
            );
        } catch (RestClientException ex) {
            LOG.error("Không gọi được WMS {}", targetUrl, ex);
            boolean timeout =
                ex.getMostSpecificCause() instanceof SocketTimeoutException;
            return ResponseEntity.status(
                timeout ? HttpStatus.GATEWAY_TIMEOUT : HttpStatus.BAD_GATEWAY
            )
                .contentType(
                    new MediaType(MediaType.TEXT_PLAIN, StandardCharsets.UTF_8)
                )
                .body(
                    (timeout
                            ? "WMS không phản hồi kịp thời."
                            : "Không kết nối được tới WMS.").getBytes(
                        StandardCharsets.UTF_8
                    )
                );
        }
    }

    private static ResponseEntity<byte[]> relay(
        int status,
        HttpHeaders sourceHeaders,
        byte[] body
    ) {
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(status);
        if (sourceHeaders != null && sourceHeaders.getContentType() != null) {
            builder.contentType(sourceHeaders.getContentType());
        }
        return builder.body(body);
    }
}

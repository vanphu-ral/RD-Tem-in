package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.config.ApplicationProperties;
import com.mycompany.myapp.security.oauth2.OidcLoginTicketStore;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.cert.CertificateFactory;
import java.time.Duration;
import java.util.Map;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManagerFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

/**
 * Vào FE public từ icon ở trang chủ mà không phải đăng nhập lại (cùng cách với QMS):
 * trang chủ mở {@code /api/auth/sso-callback?code=<mã một lần>}, BE đổi mã lấy token ở trang chủ
 * rồi đưa về FE bằng {@code oidc_ticket} như đăng nhập thường. Không ghi log mã, token, khoá.
 */
@RestController
public class HomepageSsoResource {

    private static final Logger LOG = LoggerFactory.getLogger(
        HomepageSsoResource.class
    );

    private final ApplicationProperties.PublicFe config;
    private final OidcLoginTicketStore ticketStore;
    private final RestTemplate restTemplate;

    public HomepageSsoResource(
        ApplicationProperties applicationProperties,
        OidcLoginTicketStore ticketStore,
        RestTemplateBuilder restTemplateBuilder
    ) throws GeneralSecurityException, IOException {
        this.config = applicationProperties.getPublicFe();
        this.ticketStore = ticketStore;
        SSLSocketFactory sslSocketFactory = homepageSslSocketFactory();
        this.restTemplate = restTemplateBuilder
            .requestFactory(() -> new HomepageRequestFactory(sslSocketFactory))
            .setConnectTimeout(Duration.ofSeconds(5))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    @GetMapping("/api/auth/sso-callback")
    public ResponseEntity<Void> callback(
        @RequestParam(value = "code", required = false) String code
    ) {
        Map<?, ?> token = exchange(code);
        String query = token == null
            ? "login_error=1"
            : "oidc_ticket=" +
            ticketStore.put(
                text(token, "access_token"),
                text(token, "id_token"),
                text(token, "refresh_token")
            );
        return ResponseEntity.status(HttpStatus.FOUND)
            .location(URI.create(config.getHomepageReturnUrl() + "/?" + query))
            .build();
    }

    /** @return token của trang chủ, null nếu không đổi được mã */
    private Map<?, ?> exchange(String code) {
        if (
            !StringUtils.hasText(code) ||
            !StringUtils.hasText(config.getHomepageExchangeUrl()) ||
            !StringUtils.hasText(config.getHomepageSecret())
        ) {
            LOG.warn(
                "SSO trang chủ: thiếu mã hoặc chưa cấu hình HOMEPAGE_SSO_SECRET"
            );
            return null;
        }
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Internal-Key", config.getHomepageSecret());
        try {
            Map<?, ?> body = restTemplate.postForObject(
                config.getHomepageExchangeUrl(),
                new HttpEntity<>(Map.of("code", code.trim()), headers),
                Map.class
            );
            if (body != null && text(body, "access_token") != null) {
                return body;
            }
            LOG.warn("SSO trang chủ: phản hồi không có access_token");
        } catch (RestClientException e) {
            LOG.warn(
                "SSO trang chủ: không đổi được mã ({})",
                e.getMostSpecificCause().getClass().getSimpleName()
            );
        }
        return null;
    }

    /**
     * Trang chủ dùng chứng chỉ Sectigo mới, JDK trên máy chưa có CA gốc nên báo lỗi PKIX.
     * Chỉ tin CA này cho riêng lời gọi sang trang chủ.
     */
    private static SSLSocketFactory homepageSslSocketFactory()
        throws GeneralSecurityException, IOException {
        KeyStore trusted = KeyStore.getInstance(KeyStore.getDefaultType());
        trusted.load(null, null);
        try (
            InputStream in = new ClassPathResource(
                "config/tls/sectigo-dv-r36.pem"
            ).getInputStream();
        ) {
            trusted.setCertificateEntry(
                "sectigo-dv-r36",
                CertificateFactory.getInstance("X.509").generateCertificate(in)
            );
        }
        TrustManagerFactory trustManagers = TrustManagerFactory.getInstance(
            TrustManagerFactory.getDefaultAlgorithm()
        );
        trustManagers.init(trusted);
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(null, trustManagers.getTrustManagers(), null);
        return context.getSocketFactory();
    }

    private static class HomepageRequestFactory
        extends SimpleClientHttpRequestFactory {

        private final SSLSocketFactory sslSocketFactory;

        HomepageRequestFactory(SSLSocketFactory sslSocketFactory) {
            this.sslSocketFactory = sslSocketFactory;
        }

        @Override
        protected void prepareConnection(
            HttpURLConnection connection,
            String httpMethod
        ) throws IOException {
            if (connection instanceof HttpsURLConnection) {
                ((HttpsURLConnection) connection).setSSLSocketFactory(
                    sslSocketFactory
                );
            }
            super.prepareConnection(connection, httpMethod);
        }
    }

    private static String text(Map<?, ?> body, String key) {
        Object value = body.get(key);
        return value == null ? null : value.toString();
    }
}

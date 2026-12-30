package com.mycompany.myapp.web.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import com.mycompany.myapp.security.oauth2.OidcTokenRefreshService;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestTemplate;

class OidcRefreshResourceTest {

    private static final String LOGOUT =
        "http://sso.example/protocol/openid-connect/logout";

    private final RestTemplate restTemplate = new RestTemplate();
    private final MockRestServiceServer sso =
        MockRestServiceServer.createServer(restTemplate);
    private final OidcRefreshResource resource = new OidcRefreshResource(
        new OidcTokenRefreshService(
            new InMemoryClientRegistrationRepository(
                ClientRegistration.withRegistrationId("oidc")
                    .clientId("tem_in")
                    .clientSecret("s")
                    .authorizationGrantType(
                        AuthorizationGrantType.AUTHORIZATION_CODE
                    )
                    .redirectUri("{baseUrl}/login")
                    .authorizationUri("http://sso.example/auth")
                    .tokenUri("http://sso.example/token")
                    .issuerUri("http://sso.example")
                    .build()
            ),
            restTemplate
        )
    );

    private int logout(Map<String, String> body) {
        return resource.logout(body).getStatusCodeValue();
    }

    @Test
    void logoutEndsSsoSession() {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", "tem_in");
        form.add("client_secret", "s");
        form.add("refresh_token", "r1");
        sso
            .expect(requestTo(LOGOUT))
            .andExpect(content().formData(form))
            .andRespond(withStatus(HttpStatus.NO_CONTENT));
        assertThat(logout(Map.of("refresh_token", "r1"))).isEqualTo(204);
        sso.verify();
    }

    @Test
    void ssoErrorDoesNotBlockLogout() {
        sso
            .expect(requestTo(LOGOUT))
            .andRespond(withStatus(HttpStatus.BAD_REQUEST));
        assertThat(logout(Map.of("refresh_token", "r1"))).isEqualTo(204);
        assertThat(logout(Map.of())).isEqualTo(204);
        sso.verify();
    }
}

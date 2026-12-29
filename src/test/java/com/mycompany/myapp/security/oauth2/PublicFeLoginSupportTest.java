package com.mycompany.myapp.security.oauth2;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.mycompany.myapp.config.ApplicationProperties;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;

class PublicFeLoginSupportTest {

    private static final String FE = "https://localhost:4200";
    private static final String CALLBACK =
        "https://gateway.example/rd-tem-in/login/oauth2/code/oidc";

    private final OidcLoginTicketStore tickets = new OidcLoginTicketStore();
    private final OAuth2AuthorizedClientRepository clients = mock(
        OAuth2AuthorizedClientRepository.class
    );
    private final ClientRegistration registration =
        ClientRegistration.withRegistrationId("oidc")
            .clientId("tem_in")
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
            .scope("openid")
            .authorizationUri("http://sso.example/auth")
            .tokenUri("http://sso.example/token")
            .build();

    private PublicFeLoginSupport support;
    private OAuth2AuthorizationRequestResolver resolver;

    @BeforeEach
    void setUp() {
        ApplicationProperties properties = new ApplicationProperties();
        properties.getPublicFe().setOrigins(List.of(FE));
        properties.getPublicFe().setCallbackUrl(CALLBACK);
        support = new PublicFeLoginSupport(properties, clients, tickets);
        resolver = support.authorizationRequestResolver(
            SilentSsoLoginSupport.authorizationRequestResolver(
                new InMemoryClientRegistrationRepository(registration)
            )
        );
    }

    private static MockHttpServletRequest loginRequest(String fe) {
        MockHttpServletRequest request = new MockHttpServletRequest(
            "GET",
            "/oauth2/authorization/oidc"
        );
        request.setServletPath("/oauth2/authorization/oidc");
        if (fe != null) {
            request.setParameter("fe", fe);
        }
        return request;
    }

    private MockHttpServletResponse loginSuccess(MockHttpServletRequest login)
        throws Exception {
        OAuth2AuthenticationToken auth = new OAuth2AuthenticationToken(
            new DefaultOidcUser(
                AuthorityUtils.NO_AUTHORITIES,
                new OidcIdToken(
                    "id-1",
                    Instant.now(),
                    Instant.now().plusSeconds(60),
                    Map.of("sub", "u1")
                )
            ),
            AuthorityUtils.NO_AUTHORITIES,
            "oidc"
        );
        when(clients.loadAuthorizedClient(any(), any(), any())).thenReturn(
            new OAuth2AuthorizedClient(
                registration,
                "u1",
                new OAuth2AccessToken(
                    OAuth2AccessToken.TokenType.BEARER,
                    "access-1",
                    Instant.now(),
                    Instant.now().plusSeconds(60)
                ),
                new OAuth2RefreshToken("refresh-1", Instant.now())
            )
        );
        MockHttpServletRequest callback = new MockHttpServletRequest();
        callback.setSession(login.getSession());
        MockHttpServletResponse response = new MockHttpServletResponse();
        support
            .successHandler()
            .onAuthenticationSuccess(callback, response, auth);
        return response;
    }

    @Test
    void publicFeGetsOneTimeTicket() throws Exception {
        MockHttpServletRequest login = loginRequest(FE);
        login.setParameter("prompt", "login");
        OAuth2AuthorizationRequest sent = resolver.resolve(login);
        assertThat(sent.getRedirectUri()).isEqualTo(CALLBACK);
        assertThat(sent.getAuthorizationRequestUri()).contains(
            "redirect_uri=" + CALLBACK,
            "prompt=login"
        );

        String location = loginSuccess(login).getRedirectedUrl();
        assertThat(location).startsWith(FE + "/?oidc_ticket=");
        String ticket = location.substring(location.indexOf('=') + 1);
        assertThat(tickets.take(ticket)).hasValueSatisfying(p -> {
                assertThat(p.accessToken).isEqualTo("access-1");
                assertThat(p.idToken).isEqualTo("id-1");
                assertThat(p.refreshToken).isEqualTo("refresh-1");
            });
        assertThat(tickets.take(ticket)).isEmpty();
    }

    @Test
    void ownFeKeepsOldFlow() throws Exception {
        MockHttpServletRequest login = loginRequest(null);
        assertThat(resolver.resolve(login).getRedirectUri()).isEqualTo(
            "http://localhost/login/oauth2/code/oidc"
        );
        assertThat(loginSuccess(login).getRedirectedUrl()).isEqualTo("/");
    }

    @Test
    void unknownOriginNeverGetsTicket() throws Exception {
        MockHttpServletRequest login = loginRequest("https://evil.example");
        assertThat(resolver.resolve(login).getRedirectUri()).isNotEqualTo(
            CALLBACK
        );
        assertThat(loginSuccess(login).getRedirectedUrl()).isEqualTo("/");
    }

    @Test
    void failureReturnsToPublicFe() throws Exception {
        MockHttpServletRequest login = loginRequest(FE);
        resolver.resolve(login);
        MockHttpServletResponse response = new MockHttpServletResponse();
        support
            .failureHandler(SilentSsoLoginSupport.failureHandler())
            .onAuthenticationFailure(
                login,
                response,
                new BadCredentialsException("x")
            );
        assertThat(response.getRedirectedUrl()).isEqualTo(
            FE + "/?login_error=1"
        );
    }
}

package com.mycompany.myapp.web.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.mycompany.myapp.config.ApplicationProperties;
import com.mycompany.myapp.security.oauth2.OidcLoginTicketStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.client.MockServerRestTemplateCustomizer;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

class HomepageSsoResourceTest {

    private static final String FE = "https://fe.example";
    private static final String EXCHANGE = "http://home.example/sso-exchange";

    private final ApplicationProperties properties =
        new ApplicationProperties();
    private final OidcLoginTicketStore tickets = new OidcLoginTicketStore();
    private final MockServerRestTemplateCustomizer server =
        new MockServerRestTemplateCustomizer();
    private HomepageSsoResource resource;

    @BeforeEach
    void setUp() throws Exception {
        properties.getPublicFe().setHomepageExchangeUrl(EXCHANGE);
        properties.getPublicFe().setHomepageSecret("khoa");
        properties.getPublicFe().setHomepageReturnUrl(FE);
        resource = new HomepageSsoResource(
            properties,
            tickets,
            new RestTemplateBuilder(server)
        );
    }

    private String open(String code) {
        return resource.callback(code).getHeaders().getFirst("Location");
    }

    @Test
    void codeBecomesOneTimeTicket() {
        server
            .getServer()
            .expect(requestTo(EXCHANGE))
            .andExpect(header("X-Internal-Key", "khoa"))
            .andExpect(content().json("{\"code\":\"ma-1\"}"))
            .andRespond(
                withSuccess(
                    "{\"access_token\":\"a\",\"refresh_token\":\"r\"}",
                    MediaType.APPLICATION_JSON
                )
            );
        String location = open("ma-1");
        assertThat(location).startsWith(FE + "/?oidc_ticket=");
        assertThat(
            tickets.take(location.substring(location.indexOf('=') + 1))
        ).hasValueSatisfying(p -> {
                assertThat(p.accessToken).isEqualTo("a");
                assertThat(p.idToken).isNull();
                assertThat(p.refreshToken).isEqualTo("r");
            });
        server.getServer().verify();
    }

    @Test
    void rejectedCodeGoesBackWithoutTicket() {
        server
            .getServer()
            .expect(requestTo(EXCHANGE))
            .andRespond(withStatus(HttpStatus.FORBIDDEN));
        assertThat(open("ma-sai")).isEqualTo(FE + "/?login_error=1");
    }

    @Test
    void missingCodeOrSecretNeverCallsHomepage() {
        assertThat(open(null)).isEqualTo(FE + "/?login_error=1");
        properties.getPublicFe().setHomepageSecret("");
        assertThat(open("ma-1")).isEqualTo(FE + "/?login_error=1");
        server.getServer().verify();
    }
}

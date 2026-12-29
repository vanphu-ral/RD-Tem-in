package com.mycompany.myapp.web.rest;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mycompany.myapp.config.ApplicationProperties;
import java.net.URI;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.client.MockServerRestTemplateCustomizer;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class IntegrationProxyResourceTest {

    private static final String INFO = "http://info.example/tem-in-info/api";

    private MockRestServiceServer server;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        ApplicationProperties properties = new ApplicationProperties();
        properties.getIntegration().setTemInInfoUrl(INFO);
        MockServerRestTemplateCustomizer customizer =
            new MockServerRestTemplateCustomizer();
        mvc = MockMvcBuilders.standaloneSetup(
            new IntegrationProxyResource(
                properties,
                new RestTemplateBuilder(customizer)
            )
        ).build();
        server = customizer.getServer();
    }

    @Test
    void forwardsPathAndQueryUnchanged() throws Exception {
        server
            .expect(requestTo(INFO + "/dnlnvl/full?woId=A%20B%2F1"))
            .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

        mvc
            .perform(
                get(
                    URI.create(
                        "/api/integrations/tem-in-info/dnlnvl/full?woId=A%20B%2F1"
                    )
                )
            )
            .andExpect(status().isOk())
            .andExpect(content().string("[]"));
        server.verify();
    }

    @Test
    void dropsGatewayPrefixAndKeepsNotFound() throws Exception {
        server
            .expect(requestTo(INFO + "/owtq/12"))
            .andRespond(withStatus(HttpStatus.NOT_FOUND).body("{}"));

        mvc
            .perform(
                get("/tem-in/api/integrations/tem-in-info/owtq/12").contextPath(
                    "/tem-in"
                )
            )
            .andExpect(status().isNotFound());
        server.verify();
    }

    @Test
    void rejectsPathsOutsideTheList() throws Exception {
        mvc
            .perform(get("/api/integrations/tem-in-info/other"))
            .andExpect(status().isNotFound());
    }
}

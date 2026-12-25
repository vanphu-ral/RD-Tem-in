package com.mycompany.myapp.web.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mycompany.myapp.config.ApplicationProperties;
import com.mycompany.myapp.service.WmsInternalImportService;
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/** Chạy với một WMS giả trên localhost, không gọi WMS thật. */
class WmsInternalImportResourceTest {

    private static final String PATH = "/api/import-requirements/wms/internal";
    private static final String BODY =
        "{\"general_info\": {\"note\": \"Nhập kho\", \"quantity\": 1.50, \"extra\": null}}";

    private HttpServer wms;
    private MockMvc mockMvc;
    private volatile int wmsStatus = 200;
    private volatile long wmsDelayMs = 0;
    private volatile String received;

    @BeforeEach
    void setUp() throws Exception {
        wms = HttpServer.create(
            new InetSocketAddress(InetAddress.getLoopbackAddress(), 0),
            0
        );
        wms.createContext(PATH, exchange -> {
            received = new String(
                exchange.getRequestBody().readAllBytes(),
                StandardCharsets.UTF_8
            );
            try {
                Thread.sleep(wmsDelayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            byte[] reply = "{\"message\":\"Đã nhận\"}".getBytes(
                StandardCharsets.UTF_8
            );
            exchange
                .getResponseHeaders()
                .add("Content-Type", "application/json");
            exchange.sendResponseHeaders(wmsStatus, reply.length);
            exchange.getResponseBody().write(reply);
            exchange.close();
        });
        wms.start();

        ApplicationProperties properties = new ApplicationProperties();
        properties
            .getWms()
            .setInternalImportUrl(
                "http://" +
                InetAddress.getLoopbackAddress().getHostAddress() +
                ":" +
                wms.getAddress().getPort() +
                PATH
            );
        properties.getWms().setReadTimeoutMs(1000);
        mockMvc = MockMvcBuilders.standaloneSetup(
            new WmsInternalImportResource(
                new WmsInternalImportService(properties)
            )
        ).build();
    }

    @AfterEach
    void tearDown() {
        wms.stop(0);
    }

    private ResultActions send() throws Exception {
        return mockMvc.perform(
            post(PATH)
                .contentType(MediaType.APPLICATION_JSON)
                .content(BODY.getBytes(StandardCharsets.UTF_8))
        );
    }

    @Test
    void forwardsBodyUnchangedAndRelaysResponse() throws Exception {
        send()
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON))
            .andExpect(
                content().bytes(
                    "{\"message\":\"Đã nhận\"}".getBytes(StandardCharsets.UTF_8)
                )
            );
        assertThat(received).isEqualTo(BODY);
    }

    @Test
    void relaysWmsErrors() throws Exception {
        for (int code : new int[] { 400, 401, 500 }) {
            wmsStatus = code;
            send()
                .andExpect(status().is(code))
                .andExpect(
                    content().bytes(
                        "{\"message\":\"Đã nhận\"}".getBytes(
                            StandardCharsets.UTF_8
                        )
                    )
                );
        }
    }

    @Test
    void returnsBadGatewayWhenWmsIsDown() throws Exception {
        wms.stop(0);
        send().andExpect(status().isBadGateway());
    }

    @Test
    void returnsGatewayTimeoutWhenWmsIsSlow() throws Exception {
        wmsDelayMs = 2000;
        send().andExpect(status().isGatewayTimeout());
    }
}

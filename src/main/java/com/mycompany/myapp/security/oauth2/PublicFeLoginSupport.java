package com.mycompany.myapp.security.oauth2;

import com.mycompany.myapp.config.ApplicationProperties;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.SavedRequestAwareAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

/**
 * Đăng nhập SSO nội bộ cho FE Tem_in_public (chạy HTTPS riêng, gọi BE này qua gateway).
 * FE mở {@code /oauth2/authorization/oidc?fe=<origin của FE>}; đăng nhập xong BE quay về
 * {@code <origin>/?oidc_ticket=...}, FE đổi ticket lấy token rồi gọi API bằng Bearer.
 * Không có tham số {@code fe} (FE của RD-Tem-in) thì chạy như cũ.
 */
@Component
public class PublicFeLoginSupport {

    private static final String FE_PARAM = "fe";
    private static final String FE_ORIGIN_ATTRIBUTE =
        PublicFeLoginSupport.class.getName() + ".FE_ORIGIN";

    private final ApplicationProperties.PublicFe config;
    private final OAuth2AuthorizedClientRepository authorizedClientRepository;
    private final OidcLoginTicketStore ticketStore;

    public PublicFeLoginSupport(
        ApplicationProperties applicationProperties,
        OAuth2AuthorizedClientRepository authorizedClientRepository,
        OidcLoginTicketStore ticketStore
    ) {
        this.config = applicationProperties.getPublicFe();
        this.authorizedClientRepository = authorizedClientRepository;
        this.ticketStore = ticketStore;
    }

    public OAuth2AuthorizationRequestResolver authorizationRequestResolver(
        OAuth2AuthorizationRequestResolver delegate
    ) {
        return new OAuth2AuthorizationRequestResolver() {
            @Override
            public OAuth2AuthorizationRequest resolve(
                HttpServletRequest request
            ) {
                return customize(request, delegate.resolve(request));
            }

            @Override
            public OAuth2AuthorizationRequest resolve(
                HttpServletRequest request,
                String clientRegistrationId
            ) {
                return customize(
                    request,
                    delegate.resolve(request, clientRegistrationId)
                );
            }
        };
    }

    public AuthenticationSuccessHandler successHandler() {
        AuthenticationSuccessHandler defaultHandler =
            new SavedRequestAwareAuthenticationSuccessHandler();
        return (request, response, authentication) -> {
            String origin = takeFeOrigin(request);
            if (origin == null) {
                defaultHandler.onAuthenticationSuccess(
                    request,
                    response,
                    authentication
                );
                return;
            }
            response.sendRedirect(
                origin +
                "/?oidc_ticket=" +
                createTicket(request, authentication)
            );
        };
    }

    public AuthenticationFailureHandler failureHandler(
        AuthenticationFailureHandler defaultHandler
    ) {
        return (request, response, exception) -> {
            String origin = takeFeOrigin(request);
            if (origin == null) {
                defaultHandler.onAuthenticationFailure(
                    request,
                    response,
                    exception
                );
                return;
            }
            response.sendRedirect(origin + "/?login_error=1");
        };
    }

    private OAuth2AuthorizationRequest customize(
        HttpServletRequest request,
        OAuth2AuthorizationRequest authorizationRequest
    ) {
        if (authorizationRequest == null) {
            return null;
        }
        String origin = request.getParameter(FE_PARAM);
        // Chỉ trả token về các origin đã khai báo
        if (origin == null || !config.getOrigins().contains(origin)) {
            takeFeOrigin(request);
            return authorizationRequest;
        }
        request.getSession().setAttribute(FE_ORIGIN_ATTRIBUTE, origin);
        String prompt = request.getParameter("prompt");
        return OAuth2AuthorizationRequest.from(authorizationRequest)
            // Gateway bỏ tiền tố route nên không tự suy ra được địa chỉ quay về
            .redirectUri(config.getCallbackUrl())
            .additionalParameters(params -> {
                if ("login".equals(prompt)) {
                    params.put("prompt", prompt);
                }
            })
            .build();
    }

    private String createTicket(
        HttpServletRequest request,
        Authentication authentication
    ) {
        OAuth2AuthenticationToken oauth =
            (OAuth2AuthenticationToken) authentication;
        OAuth2AuthorizedClient client =
            authorizedClientRepository.loadAuthorizedClient(
                oauth.getAuthorizedClientRegistrationId(),
                oauth,
                request
            );
        // Ticket ngắn: không nhét JWT vào Location (nginx 502 "too big header")
        return ticketStore.put(
            client.getAccessToken().getTokenValue(),
            oauth.getPrincipal() instanceof OidcUser
                ? ((OidcUser) oauth.getPrincipal()).getIdToken().getTokenValue()
                : null,
            client.getRefreshToken() == null
                ? null
                : client.getRefreshToken().getTokenValue()
        );
    }

    /** Lấy và xoá origin FE đã lưu lúc bắt đầu đăng nhập */
    private static String takeFeOrigin(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        String origin = (String) session.getAttribute(FE_ORIGIN_ATTRIBUTE);
        session.removeAttribute(FE_ORIGIN_ATTRIBUTE);
        return origin;
    }
}

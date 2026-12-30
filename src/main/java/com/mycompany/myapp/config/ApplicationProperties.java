package com.mycompany.myapp.config;

import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Properties specific to JHipster.
 * <p>
 * Properties are configured in the {@code application.yml} file.
 * See {@link tech.jhipster.config.JHipsterProperties} for a good example.
 */
@ConfigurationProperties(prefix = "application", ignoreUnknownFields = false)
public class ApplicationProperties {

    private final Sap sap = new Sap();
    private final Panacim panacim = new Panacim();
    private final ScanTotalGateway scanTotalGateway = new ScanTotalGateway();
    private final Wms wms = new Wms();
    private final PublicFe publicFe = new PublicFe();
    private final Integration integration = new Integration();

    public Sap getSap() {
        return sap;
    }

    public Panacim getPanacim() {
        return panacim;
    }

    public ScanTotalGateway getScanTotalGateway() {
        return scanTotalGateway;
    }

    public Wms getWms() {
        return wms;
    }

    public PublicFe getPublicFe() {
        return publicFe;
    }

    public Integration getIntegration() {
        return integration;
    }

    /** Đăng nhập cho FE Tem_in_public chạy HTTPS riêng — {@code application.public-fe.*}. */
    public static class PublicFe {

        /** Các origin FE được nhận token sau đăng nhập, vd https://localhost:4200 (trống = tắt) */
        private List<String> origins = new ArrayList<>();

        /** Địa chỉ SSO quay về, đi qua gateway: .../gateway-local2/tem-in/login/oauth2/code/oidc */
        private String callbackUrl = "";

        /** API trang chủ đổi mã một lần lấy token: POST {code} + header X-Internal-Key (trống = tắt) */
        private String homepageExchangeUrl = "";

        /** Khoá nội bộ thống nhất với trang chủ (đổi bằng biến môi trường HOMEPAGE_SSO_SECRET) */
        private String homepageSecret = "";

        /** FE nhận người dùng vào từ trang chủ */
        private String homepageReturnUrl = "";

        public List<String> getOrigins() {
            return origins;
        }

        public void setOrigins(List<String> origins) {
            this.origins = origins;
        }

        public String getCallbackUrl() {
            return callbackUrl;
        }

        public void setCallbackUrl(String callbackUrl) {
            this.callbackUrl = callbackUrl;
        }

        public String getHomepageExchangeUrl() {
            return homepageExchangeUrl;
        }

        public void setHomepageExchangeUrl(String homepageExchangeUrl) {
            this.homepageExchangeUrl = homepageExchangeUrl;
        }

        public String getHomepageSecret() {
            return homepageSecret;
        }

        public void setHomepageSecret(String homepageSecret) {
            this.homepageSecret = homepageSecret;
        }

        public String getHomepageReturnUrl() {
            return homepageReturnUrl;
        }

        public void setHomepageReturnUrl(String homepageReturnUrl) {
            this.homepageReturnUrl = homepageReturnUrl;
        }
    }

    /** API nội bộ BE gọi hộ FE public (FE chạy HTTPS không gọi được http://192.168.x.x). */
    public static class Integration {

        /** Danh sách user Keycloak qua APISIX — dùng Bearer của người đăng nhập, không lưu user/pass */
        private String keycloakUsersUrl =
            "http://192.168.68.110:9008/apisix/gateway/keycloak/users";

        /** Group SSO lấy từ Planning (/getGroups, /getGroupMembers?groupId=) — dùng Bearer của người đăng nhập */
        private String planningKeycloakUrl =
            "http://192.168.68.110:9008/planning/services/keycloak";

        /** QMS eBOM — chi tiết BOM (?production_no=&version=), gateway tự gắn X-API-Key */
        private String qmsBomDetailsUrl =
            "http://192.168.68.110:9008/e-bom/api/integrations/qms/bom-details";

        /** Service tem-in-info — OWTQ (SAP), Work Order, DNLNVL Planning */
        private String temInInfoUrl =
            "http://192.168.68.86:9090/tem-in-info/api";

        public String getKeycloakUsersUrl() {
            return keycloakUsersUrl;
        }

        public void setKeycloakUsersUrl(String keycloakUsersUrl) {
            this.keycloakUsersUrl = keycloakUsersUrl;
        }

        public String getPlanningKeycloakUrl() {
            return planningKeycloakUrl;
        }

        public void setPlanningKeycloakUrl(String planningKeycloakUrl) {
            this.planningKeycloakUrl = planningKeycloakUrl;
        }

        public String getQmsBomDetailsUrl() {
            return qmsBomDetailsUrl;
        }

        public void setQmsBomDetailsUrl(String qmsBomDetailsUrl) {
            this.qmsBomDetailsUrl = qmsBomDetailsUrl;
        }

        public String getTemInInfoUrl() {
            return temInInfoUrl;
        }

        public void setTemInInfoUrl(String temInInfoUrl) {
            this.temInInfoUrl = temInInfoUrl;
        }
    }

    /** Chuyển tiếp yêu cầu nhập kho sang WMS — {@code application.wms.*}. */
    public static class Wms {

        /** URL WMS nhận yêu cầu nhập kho nội bộ (server-to-server) */
        private String internalImportUrl =
            "http://192.168.20.101:9030/api/import-requirements/wms/internal";

        /** Timeout kết nối tới WMS (ms) */
        private int connectTimeoutMs = 10000;

        /** Timeout chờ WMS phản hồi (ms) */
        private int readTimeoutMs = 60000;

        public String getInternalImportUrl() {
            return internalImportUrl;
        }

        public void setInternalImportUrl(String internalImportUrl) {
            this.internalImportUrl = internalImportUrl;
        }

        public int getConnectTimeoutMs() {
            return connectTimeoutMs;
        }

        public void setConnectTimeoutMs(int connectTimeoutMs) {
            this.connectTimeoutMs = connectTimeoutMs;
        }

        public int getReadTimeoutMs() {
            return readTimeoutMs;
        }

        public void setReadTimeoutMs(int readTimeoutMs) {
            this.readTimeoutMs = readTimeoutMs;
        }
    }

    /**
     * Gửi tổng SL thực nhận (quantityReceived) của từng dòng PO sang gateway —
     * {@code application.scan-total-gateway.*}.
     */
    public static class ScanTotalGateway {

        /** false (hoặc url trống) → chỉ ghi log payload (dry-run), không gọi gateway */
        private boolean enabled = false;

        /** URL gateway nhận payload (POST JSON) */
        private String url = "";

        /** Timeout kết nối / đọc khi gọi gateway (ms) */
        private int timeoutMs = 10000;

        /** Chu kỳ job gửi bù các đơn còn thay đổi chưa gửi (ms) — mặc định 5 phút */
        private long jobIntervalMs = 300000;

        /** Đơn gửi lỗi liên tục quá số giờ này → bỏ khỏi bộ nhớ (ghi log ERROR) */
        private int pendingTtlHours = 24;

        /** Số đơn tối đa giữ trong bộ nhớ chờ gửi (vượt → bỏ đơn cũ nhất) */
        private int maxPending = 5000;

        /** Khởi động BE: nạp lại các đơn có thùng tạo / sửa trong số giờ gần nhất */
        private int startupSeedHours = 2;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getUrl() {
            return url;
        }

        public void setUrl(String url) {
            this.url = url;
        }

        public int getTimeoutMs() {
            return timeoutMs;
        }

        public void setTimeoutMs(int timeoutMs) {
            this.timeoutMs = timeoutMs;
        }

        public long getJobIntervalMs() {
            return jobIntervalMs;
        }

        public void setJobIntervalMs(long jobIntervalMs) {
            this.jobIntervalMs = jobIntervalMs;
        }

        public int getPendingTtlHours() {
            return pendingTtlHours;
        }

        public void setPendingTtlHours(int pendingTtlHours) {
            this.pendingTtlHours = pendingTtlHours;
        }

        public int getMaxPending() {
            return maxPending;
        }

        public void setMaxPending(int maxPending) {
            this.maxPending = maxPending;
        }

        public int getStartupSeedHours() {
            return startupSeedHours;
        }

        public void setStartupSeedHours(int startupSeedHours) {
            this.startupSeedHours = startupSeedHours;
        }
    }

    public static class Panacim {

        /**
         * URL PanaCIM MesApi ExecuteTransaction (server-to-server, không gọi từ browser) —
         * dùng cho tách tem (transaction SplitQuantity).
         */
        private String mesApiUrl =
            "http://172.168.6.3/PanaCIMMC/MesApi/ExecuteTransaction";

        public String getMesApiUrl() {
            return mesApiUrl;
        }

        public void setMesApiUrl(String mesApiUrl) {
            this.mesApiUrl = mesApiUrl;
        }

        /** Header UserName bắt buộc của MesApi (thiếu → PanaCIM báo lỗi) */
        private String userName = "RD00698";

        /** Header UserId của MesApi (gửi kèm, có thể để trống) */
        private String userId = "";

        public String getUserName() {
            return userName;
        }

        public void setUserName(String userName) {
            this.userName = userName;
        }

        public String getUserId() {
            return userId;
        }

        public void setUserId(String userId) {
            this.userId = userId;
        }
    }

    public static class Sap {

        /**
         * URL SAP API PostGoodsReceiptPO (server-to-server, không gọi từ browser).
         */
        private String goodsReceiptPoUrl =
            "http://192.168.68.3:8082/api/PostGoodsReceiptPO";

        /** API đóng phiếu yêu cầu chuyển kho SAP: POST {url}/{docEntry} */
        private String transferRequestCloseUrl =
            "http://192.168.68.6:5500/api/inventory-transfer-request-close";

        /** URL gateway nhận gửi SAP theo đơn → PO → vật tư (GRPO); trống → từ chối gửi */
        private String gatewayGoodsReceiptUrl = "";

        /** API đăng nhập gateway (POST {username, password} → access_token Bearer) */
        private String gatewayAuthUrl = "";

        private String gatewayAuthUsername = "";

        private String gatewayAuthPassword = "";

        public String getTransferRequestCloseUrl() {
            return transferRequestCloseUrl;
        }

        public void setTransferRequestCloseUrl(String transferRequestCloseUrl) {
            this.transferRequestCloseUrl = transferRequestCloseUrl;
        }

        public String getGatewayAuthUrl() {
            return gatewayAuthUrl;
        }

        public void setGatewayAuthUrl(String gatewayAuthUrl) {
            this.gatewayAuthUrl = gatewayAuthUrl;
        }

        public String getGatewayAuthUsername() {
            return gatewayAuthUsername;
        }

        public void setGatewayAuthUsername(String gatewayAuthUsername) {
            this.gatewayAuthUsername = gatewayAuthUsername;
        }

        public String getGatewayAuthPassword() {
            return gatewayAuthPassword;
        }

        public void setGatewayAuthPassword(String gatewayAuthPassword) {
            this.gatewayAuthPassword = gatewayAuthPassword;
        }

        public String getGatewayGoodsReceiptUrl() {
            return gatewayGoodsReceiptUrl;
        }

        public void setGatewayGoodsReceiptUrl(String gatewayGoodsReceiptUrl) {
            this.gatewayGoodsReceiptUrl = gatewayGoodsReceiptUrl;
        }

        public String getGoodsReceiptPoUrl() {
            return goodsReceiptPoUrl;
        }

        public void setGoodsReceiptPoUrl(String goodsReceiptPoUrl) {
            this.goodsReceiptPoUrl = goodsReceiptPoUrl;
        }
    }
}

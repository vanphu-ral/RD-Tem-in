export const environment = {
  production: true,
  restApiBaseUrl: "/api",
  graphqlApiUrl: "/graphql",
  graphqlWsUrl: "/graphql",
  resApiUpdateUrl: "/api",
  keycloak: {
    serverUrl: "http://192.168.68.90:8080/auth",
    realm: "QLSX",
    clientId: "tem_in",
    adminApiUsers: "/auth/admin/realms/QLSX/users",
  },
  baseInTemApiUrl: "http://192.168.68.77:8085/api",
  // baseInTemApiUrl: "http://192.168.10.99:8085/api",
  planningSapApiUrl: "http://192.168.68.86:9090/tem-in-info/api",
  // Planning qua gateway (cần Bearer token người dùng) — gửi kết quả scan
  planningGatewayUrl: "http://192.168.68.110:9008/planning/api",
  // Report: dây chuyền (production-lines) / công đoạn (processes) — gọi thẳng bằng Bearer token người dùng
  reportApiUrl: "http://192.168.68.86:9091/report/api",
};

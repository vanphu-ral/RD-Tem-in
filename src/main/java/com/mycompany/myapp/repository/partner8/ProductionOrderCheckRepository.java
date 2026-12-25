package com.mycompany.myapp.repository.partner8;

import com.mycompany.myapp.service.dto.ProductionOrderInfoDTO;
import com.mycompany.myapp.service.dto.ProductionOrderScanHistoryDTO;
import com.mycompany.myapp.service.dto.ProductionOrderUpdateHistoryDTO;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Truy vấn DB ScadaMappingInfo cho chức năng Kiểm tra Barcode (đối chiếu lệnh sản xuất). */
@Repository
public class ProductionOrderCheckRepository {

    private static final String ORDER_COLUMNS =
        "id, work_order, lot_number, number_of_plan, product_code, product_name, value_check, " +
        "line_name, status, run_time, start_time, created_time, updated_time";

    private static final String SCAN_COLUMNS =
        "id, work_order, value_check, value_scan, result, stage_name, time_scan";

    private final JdbcTemplate jdbcTemplate;

    public ProductionOrderCheckRepository(
        @Qualifier("partner8JdbcTemplate") JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // ---------------------------------------------------------------- Lệnh

    /** Điều kiện lọc danh sách lệnh; tham số null/rỗng thì bỏ qua. */
    public static class OrderFilter {

        public String workOrder;
        public String lotNumber;
        public String productCode;
        public String lineName;
        public String status;
        public LocalDate fromDate;
        public LocalDate toDate;
    }

    public List<ProductionOrderInfoDTO> findOrders(
        OrderFilter f,
        int page,
        int size
    ) {
        List<Object> args = new ArrayList<>();
        String where = buildOrderWhere(f, args);
        args.add(page * size);
        args.add(size);
        String sql =
            "SELECT " +
            ORDER_COLUMNS +
            " FROM dbo.ProductionOrderInfo" +
            where +
            " ORDER BY id DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY";
        return jdbcTemplate.query(sql, ORDER_MAPPER, args.toArray());
    }

    public long countOrders(OrderFilter f) {
        List<Object> args = new ArrayList<>();
        String sql =
            "SELECT COUNT(*) FROM dbo.ProductionOrderInfo" +
            buildOrderWhere(f, args);
        Long n = jdbcTemplate.queryForObject(sql, Long.class, args.toArray());
        return n == null ? 0 : n;
    }

    private String buildOrderWhere(OrderFilter f, List<Object> args) {
        StringBuilder sb = new StringBuilder(" WHERE 1=1");
        addLike(sb, args, "work_order", f.workOrder);
        addLike(sb, args, "lot_number", f.lotNumber);
        addLike(sb, args, "product_code", f.productCode);
        addLike(sb, args, "line_name", f.lineName);
        if (hasText(f.status)) {
            sb.append(" AND status = ?");
            args.add(f.status.trim());
        }
        if (f.fromDate != null) {
            sb.append(" AND created_time >= ?");
            args.add(Timestamp.valueOf(f.fromDate.atStartOfDay()));
        }
        if (f.toDate != null) {
            sb.append(" AND created_time < ?");
            args.add(Timestamp.valueOf(f.toDate.plusDays(1).atStartOfDay()));
        }
        return sb.toString();
    }

    public Optional<ProductionOrderInfoDTO> findOrderById(Integer id) {
        List<ProductionOrderInfoDTO> rows = jdbcTemplate.query(
            "SELECT " +
            ORDER_COLUMNS +
            " FROM dbo.ProductionOrderInfo WHERE id = ?",
            ORDER_MAPPER,
            id
        );
        return rows.stream().findFirst();
    }

    public int updateValueCheck(Integer id, String valueCheck) {
        return jdbcTemplate.update(
            "UPDATE dbo.ProductionOrderInfo SET value_check = ?, updated_time = GETDATE() WHERE id = ?",
            valueCheck,
            id
        );
    }

    // ---------------------------------------------------- Lịch sử chỉnh sửa

    public void insertUpdateHistory(
        Integer woId,
        String userName,
        String detail
    ) {
        jdbcTemplate.update(
            "INSERT INTO dbo.ProductionOrderUpdateHistory (wo_id, user_name, detail, update_time) VALUES (?, ?, ?, GETDATE())",
            woId,
            userName,
            detail
        );
    }

    public List<ProductionOrderUpdateHistoryDTO> findUpdateHistory(
        Integer woId
    ) {
        return jdbcTemplate.query(
            "SELECT id, wo_id, user_name, detail, update_time FROM dbo.ProductionOrderUpdateHistory " +
            "WHERE wo_id = ? ORDER BY update_time DESC, id DESC",
            (rs, i) -> {
                ProductionOrderUpdateHistoryDTO d =
                    new ProductionOrderUpdateHistoryDTO();
                d.setId(rs.getInt("id"));
                d.setWoId((Integer) rs.getObject("wo_id"));
                d.setUserName(rs.getString("user_name"));
                d.setDetail(rs.getString("detail"));
                d.setUpdateTime(toLocal(rs.getTimestamp("update_time")));
                return d;
            },
            woId
        );
    }

    // ----------------------------------------------------------- Lịch sử scan

    public ProductionOrderScanHistoryDTO insertScan(
        String workOrder,
        String valueCheck,
        String valueScan,
        String result,
        String stageName
    ) {
        return jdbcTemplate.queryForObject(
            "INSERT INTO dbo.ProductionOrderScanHistory (work_order, value_check, value_scan, result, stage_name, time_scan) " +
            "OUTPUT INSERTED.id, INSERTED.work_order, INSERTED.value_check, INSERTED.value_scan, " +
            "INSERTED.result, INSERTED.stage_name, INSERTED.time_scan " +
            "VALUES (?, ?, ?, ?, ?, GETDATE())",
            SCAN_MAPPER,
            workOrder,
            valueCheck,
            valueScan,
            result,
            stageName
        );
    }

    public List<ProductionOrderScanHistoryDTO> findScans(
        String workOrder,
        String stageName,
        String result,
        int page,
        int size
    ) {
        List<Object> args = new ArrayList<>();
        String where = buildScanWhere(workOrder, stageName, result, args);
        args.add(page * size);
        args.add(size);
        return jdbcTemplate.query(
            "SELECT " +
            SCAN_COLUMNS +
            " FROM dbo.ProductionOrderScanHistory" +
            where +
            " ORDER BY time_scan DESC, id DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY",
            SCAN_MAPPER,
            args.toArray()
        );
    }

    public long countScans(String workOrder, String stageName, String result) {
        List<Object> args = new ArrayList<>();
        String sql =
            "SELECT COUNT(*) FROM dbo.ProductionOrderScanHistory" +
            buildScanWhere(workOrder, stageName, result, args);
        Long n = jdbcTemplate.queryForObject(sql, Long.class, args.toArray());
        return n == null ? 0 : n;
    }

    private String buildScanWhere(
        String workOrder,
        String stageName,
        String result,
        List<Object> args
    ) {
        StringBuilder sb = new StringBuilder(" WHERE work_order = ?");
        args.add(workOrder);
        if (hasText(stageName)) {
            sb.append(" AND stage_name = ?");
            args.add(stageName.trim());
        }
        if (hasText(result)) {
            sb.append(" AND result = ?");
            args.add(result.trim());
        }
        return sb.toString();
    }

    /** Tổng hợp theo công đoạn: stageName, total, okCount, ngCount. */
    public List<Map<String, Object>> summarizeScans(String workOrder) {
        return jdbcTemplate.queryForList(
            "SELECT stage_name AS stageName, COUNT(*) AS total, " +
            "SUM(CASE WHEN result = 'OK' THEN 1 ELSE 0 END) AS okCount, " +
            "SUM(CASE WHEN result = 'NG' THEN 1 ELSE 0 END) AS ngCount " +
            "FROM dbo.ProductionOrderScanHistory WHERE work_order = ? " +
            "GROUP BY stage_name ORDER BY stage_name",
            workOrder
        );
    }

    // ---------------------------------------------------------------- helper

    private static void addLike(
        StringBuilder sb,
        List<Object> args,
        String column,
        String value
    ) {
        if (hasText(value)) {
            sb.append(" AND ").append(column).append(" LIKE ?");
            args.add("%" + value.trim() + "%");
        }
    }

    private static boolean hasText(String s) {
        return s != null && !s.trim().isEmpty();
    }

    private static LocalDateTime toLocal(Timestamp ts) {
        return ts == null ? null : ts.toLocalDateTime();
    }

    private static final RowMapper<ProductionOrderInfoDTO> ORDER_MAPPER = (
        ResultSet rs,
        int i
    ) -> {
        ProductionOrderInfoDTO d = new ProductionOrderInfoDTO();
        d.setId(rs.getInt("id"));
        d.setWorkOrder(rs.getString("work_order"));
        d.setLotNumber(rs.getString("lot_number"));
        d.setNumberOfPlan((Integer) rs.getObject("number_of_plan"));
        d.setProductCode(rs.getString("product_code"));
        d.setProductName(rs.getString("product_name"));
        d.setValueCheck(rs.getString("value_check"));
        d.setLineName(rs.getString("line_name"));
        d.setStatus(rs.getString("status"));
        d.setRunTime(toLocal(rs.getTimestamp("run_time")));
        d.setStartTime(toLocal(rs.getTimestamp("start_time")));
        d.setCreatedTime(toLocal(rs.getTimestamp("created_time")));
        d.setUpdatedTime(toLocal(rs.getTimestamp("updated_time")));
        return d;
    };

    private static final RowMapper<ProductionOrderScanHistoryDTO> SCAN_MAPPER =
        ProductionOrderCheckRepository::mapScan;

    private static ProductionOrderScanHistoryDTO mapScan(ResultSet rs, int i)
        throws SQLException {
        ProductionOrderScanHistoryDTO d = new ProductionOrderScanHistoryDTO();
        d.setId(rs.getInt("id"));
        d.setWorkOrder(rs.getString("work_order"));
        d.setValueCheck(rs.getString("value_check"));
        d.setValueScan(rs.getString("value_scan"));
        d.setResult(rs.getString("result"));
        d.setStageName(rs.getString("stage_name"));
        d.setTimeScan(toLocal(rs.getTimestamp("time_scan")));
        return d;
    }
}

package com.mycompany.renderQr.service;

import com.mycompany.renderQr.dto.RenderQrLabelDTO;
import com.mycompany.renderQr.dto.RenderQrRequest;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import net.sf.jasperreports.engine.JRException;
import net.sf.jasperreports.engine.JasperExportManager;
import net.sf.jasperreports.engine.JasperFillManager;
import net.sf.jasperreports.engine.JasperPrint;
import net.sf.jasperreports.engine.JasperReport;
import net.sf.jasperreports.engine.data.JRMapCollectionDataSource;
import net.sf.jasperreports.engine.util.JRLoader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

@Service
public class RenderQrService {

    private static final Logger LOG = LoggerFactory.getLogger(
        RenderQrService.class
    );

    private static final String PAPER_SIZE_40x100 = "40x100mm";

    private static final String TEMPLATE_40x100 =
        "templates/label_40x100mm.jasper";

    private static final String PAPER_SIZE_100x100 = "100x100mm";

    private static final String TEMPLATE_100x100 =
        "templates/label_100x100mm.jasper";

    private static final String PAPER_SIZE_A5 = "A5";

    private static final String TEMPLATE_A5 = "templates/label_A5.jasper";

    /**
     * Generate a PDF containing the requested labels using the template that
     * matches {@code request.paperSize}.
     *
     * @param request the render request containing the labels and paper size.
     * @return the generated PDF as a byte array.
     */
    public byte[] renderQrPdf(RenderQrRequest request) {
        String paperSize = request.getPaperSize();
        LOG.debug(
            "Request to render {} QR labels with paper size {}",
            request.getLabels().size(),
            paperSize
        );

        String templateName = resolveTemplate(paperSize);

        try {
            InputStream jasperStream = new ClassPathResource(
                templateName
            ).getInputStream();
            if (jasperStream == null) {
                LOG.error("Cannot find report template: {}", templateName);
                throw new RuntimeException(
                    "Report template not found: " + templateName
                );
            }

            JasperReport jasperReport = (JasperReport) JRLoader.loadObject(
                jasperStream
            );

            List<Map<String, ?>> records = new ArrayList<>();
            for (RenderQrLabelDTO label : request.getLabels()) {
                records.add(toRecord(label));
            }

            JRMapCollectionDataSource dataSource =
                new JRMapCollectionDataSource(records);

            Map<String, Object> parameters = new HashMap<>();

            JasperPrint jasperPrint = JasperFillManager.fillReport(
                jasperReport,
                parameters,
                dataSource
            );

            return JasperExportManager.exportReportToPdf(jasperPrint);
        } catch (JRException e) {
            LOG.error("JasperReports error: {}", e.getMessage(), e);
            throw new RuntimeException(
                "Failed to render QR labels: " + e.getMessage(),
                e
            );
        } catch (Exception e) {
            LOG.error(
                "Unexpected error rendering QR labels: {}",
                e.getMessage(),
                e
            );
            throw new RuntimeException(
                "Failed to render QR labels: " + e.getMessage(),
                e
            );
        }
    }

    private String resolveTemplate(String paperSize) {
        if (PAPER_SIZE_40x100.equalsIgnoreCase(paperSize)) {
            return TEMPLATE_40x100;
        }
        if (PAPER_SIZE_100x100.equalsIgnoreCase(paperSize)) {
            return TEMPLATE_100x100;
        }
        if (PAPER_SIZE_A5.equalsIgnoreCase(paperSize)) {
            return TEMPLATE_A5;
        }
        throw new UnsupportedOperationException(
            "Unsupported paper size: " +
            paperSize +
            ". Currently only '40x100mm', '100x100mm', and 'A5' are supported."
        );
    }

    /**
     * Convert a label DTO into a field map. Multiple keys are registered per
     * value so the data source can resolve the template's field regardless of
     * the exact naming/capitalization used in the .jasper template.
     */
    private Map<String, Object> toRecord(RenderQrLabelDTO label) {
        Map<String, Object> record = new HashMap<>();

        put(record, label.getId(), "id", "ID");
        put(
            record,
            label.getProductOfRequestId(),
            "productOfRequestId",
            "ProductOfRequestId"
        );
        put(record, label.getReelID(), "ReelID", "reelID");
        put(record, label.getSapCode(), "sapCode", "SAPCode");
        put(record, label.getProductName(), "productName", "ProductName");
        put(
            record,
            label.getPartNumber(),
            "partNumber",
            "field_partNumber",
            "PartNumber"
        );
        put(record, label.getLot(), "lot", "Lot");
        put(
            record,
            label.getInitialQuantity(),
            "initialQuantity",
            "field_initialQuantity",
            "InitialQuantity"
        );
        put(record, label.getVendor(), "vendor", "Vendor");
        put(record, label.getUserData1(), "userData1", "UserData1");
        put(record, label.getUserData2(), "userData2", "UserData2");
        put(record, label.getUserData3(), "userData3", "UserData3");
        put(record, label.getUserData4(), "userData4", "UserData4");
        put(record, label.getUserData5(), "userData5", "UserData5");
        put(record, label.getStorageUnit(), "storageUnit", "StorageUnit");
        put(
            record,
            label.getExpirationDate(),
            "expirationDate",
            "ExpirationDate"
        );
        put(
            record,
            label.getManufacturingDate(),
            "manufacturingDate",
            "ManufacturingDate"
        );
        put(record, label.getArrivalDate(), "arrivalDate", "ArrivalDate");
        put(record, label.getQrCode(), "QRCode", "qrCode");
        put(record, label.getWeight(), "weight", "Weight");
        put(record, label.getDimensions(), "dimensions", "Dimensions");
        put(record, label.getColor(), "color", "field_color", "Color");
        put(
            record,
            label.getOperator(),
            "operator",
            "field_operator",
            "Operator"
        );
        put(record, label.getInvoiceNo(), "invoiceNo", "InvoiceNo");
        put(record, label.getUnit(), "unit", "Unit");
        put(record, label.getUnitOfsize(), "unitOfsize", "UnitOfsize");
        put(record, label.getUnitOfWeight(), "unitOfWeight", "UnitOfWeight");
        put(record, label.getBoxNo(), "boxNo", "BoxNo");

        return record;
    }

    private void put(Map<String, Object> record, Object value, String... keys) {
        if (value == null) {
            return;
        }
        for (String key : keys) {
            record.put(key, value);
        }
    }
}

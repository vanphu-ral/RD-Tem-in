import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { NotViewOnlyDirective } from "app/shared/auth/not-view-only.directive";
import {
  MatDialogModule,
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialog,
} from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatChipsModule } from "@angular/material/chips";
import { QRCodeComponent } from "angularx-qrcode";
import {
  PrintPalletDialogComponent,
  // PrintPalletData,
} from "../print-pallet-dialog/print-pallet-dialog.component";
import { PrintPalletData } from "../service/pallet.service";
import {
  PalletData,
  ScanPalletDialogComponent,
} from "../scan-pallet-dialog/scan-pallet-dialog.component";
import * as XLSX from "xlsx";
import { PlanningWorkOrderService } from "../service/planning-work-order.service";
import { finalize } from "rxjs";
import { BoxDetailData } from "../detail-box-dialog/detail-box-dialog.component";
import { WarehouseNoteInfo } from "../add-new/add-new-lenh-san-xuat.component";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";

export interface PalletDetailData {
  id?: number;
  stt: number;
  tenSanPham: string;
  noSKU: string;
  createdAt: string;
  tongPallet: number;
  tongSlSp: number;
  tongSoThung: number;
  serialPallet: string;
  khachHang?: string;
  poNumber?: string;
  dateCode?: string;
  qdsx?: string;
  note: string;
  thungScan?: number;
  nguoiKiemTra?: string;
  ketQuaKiemTra?: string;
  subItems?: PalletBoxItem[];
  branch?: string; // Ngành
  team?: string; // Tổ
  boxItems?: any[]; // Box data for print dialog
  maLenhSanXuatId?: number; // Production order ID
  validReelIds?: string[]; // Valid reel IDs for this production order
  tienDoScan?: number;
  thuTuPallet?: number;
  scannedBoxes?: any;
  locationCode?: string;
  printStatus?: boolean;
  productType?: string;
  version?: string;
  maSAP?: string;
  woId?: string;
  erpWo?: string;
  maLenhSanXuat?: string;
}
export interface PalletExcelRow {
  productionLine: string; // Production Line
  lot: string; // Lot
  poCode: string; // PoCode
  planningCode: string; // Planning Code
  numberOfItems: number; // Number Items
  itemCode: string; // ItemCode
  productName: string; // ProductName
  sapWo: string; // SapWo
  version: string; // Version
  qtyBox: number; // QtyBox
  customers: string; // Customers
  dateCode: string; // DateCode
  manufactureDate: string; // ManufactureDate
  qdsx: string; // QDSX
  inspectionResult: string; // Kết Quả Kiểm Tra
  inspector: string; // Người kiểm tra
  totalQuantity: number; // Tổng số lượng SP
  itemNoSku: string; // Item No/SKU
  boxesPerPallet: number; // SL/Thùng
  branch: string; // Ngành
  team: string; // Tổ
}
export interface PalletBoxItem {
  id?: number;
  stt: number;
  maPallet: string;
  tongSoThung: number;
  qrCode?: string;
  tienDoScan?: number;
  sucChua?: string;
  parentPalletIndex?: number;
  tenSanPham?: string;
  thungScan?: number;
  lotNumber?: string;
  noSKU?: string;
  scannedBoxes?: string[];
  thuTuPallet?: number;
  printStatus?: boolean;
}

// Multi-mode data interface
export interface MultiPalletDialogData {
  mode: "single" | "multiple";
  singleData?: PalletDetailData;
  multipleData?: PalletDetailData[];
  boxItems?: any[]; // Box data for print dialog
  poCounters?: Map<string, number>;
}

@Component({
  selector: "jhi-detail-pallet-dialog",
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatChipsModule,
    QRCodeComponent,
    NotViewOnlyDirective,
  ],
  templateUrl: "./detail-pallet-dialog.component.html",
  styleUrls: ["./detail-pallet-dialog.component.scss"],
})
export class PalletDetailDialogComponent implements OnInit {
  displayedColumns: string[] = [
    "stt",
    "maPallet",
    "maPalletCode",
    "tienDoScan",
    "sucChua",
    "tuyChon",
  ];
  displayedColumnsMulti: string[] = [
    "stt",
    "tenSanPham",
    "maPallet",
    "maPalletCode",
    "tienDoScan",
    "sucChua",
    "tuyChon",
  ];
  warehouseNoteInfo!: WarehouseNoteInfo;
  palletBoxItems: PalletBoxItem[] = [];
  // true nếu đã in trong dialog này, để trang add-new tải lại trạng thái
  hasPrinted = false;
  paginatedItems: PalletBoxItem[] = [];

  isLoadingProgress: { [maPallet: string]: boolean } = {};

  // Mode tracking
  isMultipleMode = false;
  palletSources: PalletDetailData[] = [];

  // Single mode data
  singlePalletData?: PalletDetailData;

  // Box data from parent component
  boxItems: BoxDetailData[] = [];

  // Pagination
  pageSize = 10;
  pageIndex = 0;
  totalItems = 0;
  private globalScannedBoxesCache: Set<string> | null = null;
  private isLoadingGlobalScanned = false;
  constructor(
    public dialogRef: MatDialogRef<PalletDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: MultiPalletDialogData,
    private dialog: MatDialog,
    private planningService: PlanningWorkOrderService,
    private snackBar: MatSnackBar,
    private accountService: AccountService,
  ) {}

  /** Tài khoản chỉ xem: disable in / scan, ẩn xoá */
  get isViewOnly(): boolean {
    return this.accountService.hasAnyAuthority(Authority.WMS_VIEW_ONLY);
  }

  ngOnInit(): void {
    this.initializeData();
    this.loadPalletBoxItems();
    this.updatePaginatedItems();
  }

  getDisplayedColumns(): string[] {
    return this.isMultipleMode
      ? this.displayedColumnsMulti
      : this.displayedColumns;
  }

  getDialogTitle(): string {
    if (this.isMultipleMode) {
      return `Chi tiết tất cả Pallet (${this.palletSources.length} đơn)`;
    }
    return "Chi tiết Pallet";
  }

  getTotalStats(): {
    tongPallet: number;
    tongThung: number;
    tongSanPham: number;
  } {
    return {
      tongPallet: this.palletBoxItems.length,
      tongThung: this.palletSources.reduce(
        (sum, p) => sum + p.tongSoThung * p.tongPallet,
        0,
      ),
      tongSanPham: this.palletSources.reduce((sum, p) => sum + p.tongSlSp, 0),
    };
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.updatePaginatedItems();
  }

  getProgressPercentage(item: PalletBoxItem): number {
    const scanned = item.tienDoScan ?? 0;
    return (scanned / item.thungScan!) * 100;
  }

  public onExport(): void {
    console.log("Starting export...");

    //  1. Thu thập dữ liệu
    const exportData: PalletExcelRow[] = [];

    this.palletBoxItems.forEach((palletBoxItem, index) => {
      const sourceData = this.isMultipleMode
        ? this.palletSources[palletBoxItem.parentPalletIndex ?? 0]
        : this.singlePalletData;

      if (!sourceData) {
        console.warn(` Không tìm thấy source data cho item ${index}`);
        return;
      }

      //  Tạo row data cho mỗi pallet
      const row: PalletExcelRow = {
        // Thông tin sản xuất
        productionLine: "", // Có thể lấy từ metadata
        lot: sourceData.serialPallet ?? "", // Lot từ serial pallet
        poCode: sourceData.poNumber ?? "",
        planningCode: "", // Cần bổ sung nếu có
        numberOfItems: palletBoxItem.tongSoThung ?? 0,

        // Thông tin sản phẩm
        itemCode: sourceData.noSKU ?? "",
        productName: sourceData.tenSanPham ?? "",
        sapWo: "", // Cần lấy từ parent component
        version: "", // Cần lấy từ parent component

        // Thông tin đóng gói
        qtyBox: palletBoxItem.tongSoThung ?? 0,
        customers: sourceData.khachHang ?? "",
        dateCode: sourceData.dateCode ?? "",
        manufactureDate: sourceData.createdAt
          ? new Date(sourceData.createdAt)
              .toLocaleDateString("en-GB")
              .replace(/\//g, "")
          : "",

        // Thông tin kiểm tra
        qdsx: sourceData.qdsx ?? "",
        inspectionResult: sourceData.ketQuaKiemTra ?? "",
        inspector: sourceData.nguoiKiemTra ?? "",

        // Thống kê
        totalQuantity: sourceData.tongSlSp ?? 0,
        itemNoSku: sourceData.noSKU ?? "",
        boxesPerPallet: palletBoxItem.tongSoThung ?? 0,

        // Phân loại
        branch: sourceData.branch ?? "",
        team: sourceData.team ?? "",
      };

      exportData.push(row);
    });

    console.log(" Export data:", exportData);

    //  2. Tạo worksheet với headers Tiếng Việt
    const worksheet = XLSX.utils.json_to_sheet(exportData, {
      header: [
        "productionLine",
        "lot",
        "poCode",
        "planningCode",
        "numberOfItems",
        "itemCode",
        "productName",
        "sapWo",
        "version",
        "qtyBox",
        "customers",
        "dateCode",
        "manufactureDate",
        "qdsx",
        "inspectionResult",
        "inspector",
        "totalQuantity",
        "itemNoSku",
        "boxesPerPallet",
        "branch",
        "team",
      ],
    });

    const headerMapping: { [key: string]: string } = {
      productionLine: "ProductionLine",
      lot: "Lot",
      poCode: "PoCode",
      planningCode: "PlanningCode",
      numberOfItems: "Numbe Items",
      itemCode: "ItemCode",
      productName: "ProductName",
      sapWo: "SapWo",
      version: "Versio",
      qtyBox: "QtyBox",
      customers: "Customers",
      dateCode: "DateCode",
      manufactureDate: "ManufactureDa",
      qdsx: "QDSX",
      inspectionResult: "Kết Quả Kiểm Tra",
      inspector: "Người kiểm tra",
      totalQuantity: "Tổng số lượng SP",
      itemNoSku: "Item No/SKU",
      boxesPerPallet: "SL/Thùng",
      branch: "Ngành",
      team: "Tổ",
    };

    // Replace headers
    const range = XLSX.utils.decode_range(worksheet["!ref"] ?? "A1");
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_col(C) + "1";
      if (!worksheet[address]) {
        continue;
      }

      const originalHeader = worksheet[address].v;
      if (headerMapping[originalHeader]) {
        worksheet[address].v = headerMapping[originalHeader];
      }
    }

    //  4. Styling (optional - set column widths)
    const columnWidths = [
      { wch: 20 }, // ProductionLine
      { wch: 15 }, // Lot
      { wch: 12 }, // PoCode
      { wch: 15 }, // PlanningCode
      { wch: 12 }, // Numbe Items
      { wch: 12 }, // ItemCode
      { wch: 30 }, // ProductName
      { wch: 15 }, // SapWo
      { wch: 10 }, // Version
      { wch: 10 }, // QtyBox
      { wch: 15 }, // Customers
      { wch: 12 }, // DateCode
      { wch: 15 }, // ManufactureDate
      { wch: 12 }, // QDSX
      { wch: 18 }, // Kết Quả Kiểm Tra
      { wch: 15 }, // Người kiểm tra
      { wch: 15 }, // Tổng số lượng SP
      { wch: 15 }, // Item No/SKU
      { wch: 12 }, // SL/Thùng
      { wch: 12 }, // Ngành
      { wch: 12 }, // Tổ
    ];
    worksheet["!cols"] = columnWidths;

    //  5. Tạo workbook và xuất file
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Pallet Details");

    // Tạo tên file với timestamp
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, -5);
    const fileName = `Pallet_Export_${timestamp}.xlsx`;

    // Xuất file
    XLSX.writeFile(workbook, fileName);

    console.log(` Exported to ${fileName}`);
  }

  onClose(): void {
    this.dialogRef.close({
      updated: true,
      remainingCount: this.palletBoxItems.length,
      remainingSources: this.palletSources,
      deletedCount:
        this.data.mode === "multiple"
          ? (this.data.multipleData?.length ?? 0) - this.palletSources.length
          : this.palletBoxItems.length === 0
            ? 1
            : 0,
    });
  }
  // SỬA LẠI HÀM onDeletePallet
  onDeletePallet(item: PalletBoxItem): void {
    if (item.printStatus) {
      this.snackBar.open("Pallet đã in, không thể xóa!", "Đóng", {
        duration: 3000,
      });
      return;
    }
    // 1) Try get sourceData by index first
    let sourceData: any;
    if (this.isMultipleMode) {
      const idx = item.parentPalletIndex ?? 0;
      sourceData = this.palletSources?.[idx];
    } else {
      sourceData = this.singlePalletData;
    }

    // 2) Fallback: try find by parent id (if item has parentId) or by serial
    const itemSerial = (item.maPallet || "").toString().trim();
    if (!sourceData) {
      // try find in palletSources by matching serial or id
      sourceData = (this.palletSources || []).find((s: any) => {
        if (!s) {
          return false;
        }
        if (s.id && item.parentPalletIndex && s.id === item.parentPalletIndex) {
          return true;
        }
        const serial = (s.serialPallet || s.subItems?.[0]?.maPallet || "")
          .toString()
          .trim();
        return serial && serial === itemSerial;
      });
    }

    if (!sourceData) {
      // try find in palletBoxItems (flat list) as last resort
      sourceData = (this.palletBoxItems || []).find((b: any) => {
        const serial = (b.maPallet || b.serialPallet || "").toString().trim();
        return serial && serial === itemSerial;
      });
    }

    if (!sourceData) {
      console.error("Không tìm thấy source data cho pallet", {
        item,
        palletSources: this.palletSources,
      });
      this.snackBar.open(
        "Không tìm thấy dữ liệu pallet để xóa. Vui lòng thử lại.",
        "Đóng",
        { duration: 3000, panelClass: ["error-snackbar"] },
      );
      return;
    }

    // 3) Tìm subItem trong sourceData (nếu có)
    let palletIdToDelete: number | undefined;
    let isSubItem = false;
    if (Array.isArray(sourceData.subItems) && sourceData.subItems.length > 0) {
      const subItem = sourceData.subItems.find(
        (sub: any) =>
          (sub.maPallet || sub.serialPallet || "").toString().trim() ===
          itemSerial,
      );
      if (subItem) {
        palletIdToDelete = subItem.id ?? sourceData.id;
        isSubItem = true;
        console.log("Deleting subItem:", {
          maPallet: subItem.maPallet,
          subItemId: subItem.id,
          parentId: sourceData.id,
          willDelete: palletIdToDelete,
        });
      }
    }

    // nếu không tìm thấy subItem, xóa whole pallet (sourceData)
    if (!palletIdToDelete) {
      palletIdToDelete = sourceData.id;
      console.log("Deleting direct pallet:", {
        serialPallet: sourceData.serialPallet,
        id: palletIdToDelete,
      });
    }

    if (!palletIdToDelete || palletIdToDelete <= 0 || isNaN(palletIdToDelete)) {
      console.error("Invalid pallet ID:", palletIdToDelete);
      this.snackBar.open("ID pallet không hợp lệ", "Đóng", {
        duration: 3000,
        panelClass: ["error-snackbar"],
      });
      return;
    }

    const confirmDialog = this.dialog.open(ConfirmDialogComponent, {
      width: "400px",
      data: {
        title: "Xác nhận xóa",
        message: `Bạn có chắc chắn muốn xóa pallet "${item.maPallet}"?\n\n(ID: ${palletIdToDelete})`,
        confirmText: "Xóa",
        cancelText: "Hủy",
        type: "warn",
      },
    });

    confirmDialog.afterClosed().subscribe((confirmed: boolean) => {
      if (!confirmed) {
        return;
      }

      // gọi API xóa, sau đó cập nhật FE
      this.deletePallet(palletIdToDelete!, item);
    });
  }

  onPrint(item: PalletBoxItem): void {
    const sourceData = this.isMultipleMode
      ? this.palletSources[item.parentPalletIndex ?? 0]
      : this.singlePalletData;

    if (!sourceData) {
      console.error("Không tìm thấy source data cho pallet");
      return;
    }

    console.log("=== DEBUG onPrint ===");
    console.log("sourceData.productType:", sourceData.productType);
    console.log("item.scannedBoxes:", item.scannedBoxes);
    console.log("sourceData.boxItems:", sourceData.boxItems);

    let tongSoSanPhamTrongPallet = 0;
    let soLuongSanPhamTrongMotThung = 0;
    let firstBoxSerial = "";
    let lotNumber = "";

    // ===== XỬ LÝ THEO LOẠI SẢN PHẨM =====
    if (item.scannedBoxes && item.scannedBoxes.length > 0) {
      // THÀNH PHẨM
      if (sourceData.productType === "Thành phẩm") {
        item.scannedBoxes.forEach((scannedSerial, index) => {
          const trimmedSerial = scannedSerial.trim();

          for (const box of sourceData.boxItems ?? []) {
            // Ưu tiên check subItems trước
            const subItem = box.subItems?.find(
              (sub: { maThung: string }) => sub.maThung === trimmedSerial,
            );
            if (subItem) {
              tongSoSanPhamTrongPallet += subItem.soLuong || 0;
              if (index === 0) {
                soLuongSanPhamTrongMotThung = subItem.soLuong || 0;
                firstBoxSerial = subItem.maThung;
                lotNumber = box.lotNumber || "";
              }
              break;
            }

            // Nếu không phải subItem thì check box cha
            if (box.serialBox === trimmedSerial) {
              tongSoSanPhamTrongPallet += box.soLuongSp || 0;
              if (index === 0) {
                soLuongSanPhamTrongMotThung = box.soLuongSp || 0;
                firstBoxSerial = box.serialBox;
                lotNumber = box.lotNumber || "";
              }
              break;
            }
          }
        });
      }
      // BÁN THÀNH PHẨM
      else if (sourceData.productType === "Bán thành phẩm") {
        item.scannedBoxes.forEach((scannedSerial, index) => {
          const trimmedSerial = scannedSerial.trim();

          // Tìm trong reelDataList (đã được truyền vào boxItems)
          const reel = (sourceData.boxItems ?? []).find(
            (r: any) => r.reelID === trimmedSerial,
          );

          if (reel) {
            if (index === 0) {
              soLuongSanPhamTrongMotThung = reel.initialQuantity || 0;
              firstBoxSerial = reel.reelID;
              lotNumber = reel.lot || "";
              tongSoSanPhamTrongPallet += reel.initialQuantity || 0;
            }
          } else {
            console.warn("Không tìm thấy reel:", trimmedSerial);
          }
        });
      }
    }
    const soThungDuKienNum = Number(item.tongSoThung ?? 0);
    const soLuongSpTrong1ThungNum = Number(soLuongSanPhamTrongMotThung ?? 0);

    // Tổng SP theo cấu hình (số thùng × SP/thùng) chỉ dùng cho Bán thành phẩm — giống "In tất cả"
    // ở màn chi tiết; Thành phẩm để trống → phiếu nội địa lấy tổng SP đã scan (soLuongCaiDatPallet)
    const totalProductsOnPallet =
      sourceData.productType === "Bán thành phẩm"
        ? soThungDuKienNum * soLuongSpTrong1ThungNum
        : undefined;
    const poKey = (sourceData.poNumber ?? "").trim().toUpperCase();
    let thuTuGiaPallet: number;
    if (poKey) {
      const current = this.data.poCounters?.get(poKey) ?? 0;
      const nextCounter = current + 1;
      this.data.poCounters?.set(poKey, nextCounter);
      thuTuGiaPallet = nextCounter;
    } else {
      thuTuGiaPallet = item.stt;
    }

    const printData: PrintPalletData = {
      // id từng pallet (pallet-infor-detail) — id nhóm chỉ là id pallet đầu → cập nhật trạng thái in sai
      id: item.id ?? sourceData.id,
      khachHang: sourceData.khachHang ?? "N/A",
      serialPallet: item.maPallet,
      tenSanPham: sourceData.tenSanPham,
      poNumber: sourceData.poNumber ?? "",
      itemNoSku: sourceData.noSKU ?? "",
      dateCode: sourceData.dateCode ?? "",
      soQdsx: sourceData.qdsx ?? "",
      ngaySanXuat: new Date(sourceData.createdAt).toLocaleDateString("vi-VN"),
      nguoiKiemTra: sourceData.nguoiKiemTra ?? "",
      ketQuaKiemTra: sourceData.ketQuaKiemTra ?? "",

      nganh: sourceData.branch ?? "",
      led2: sourceData.branch ?? "",
      to: sourceData.team ?? "",
      lpl2: sourceData.team ?? "",

      soLuongCaiDatPallet: tongSoSanPhamTrongPallet,
      // thuTuGiaPallet: thuTuGiaPallet,
      thuTuGiaPallet: item.thuTuPallet ?? sourceData.thuTuPallet ?? 1,
      soLuongBaoNgoaiThungGiaPallet: item.tongSoThung.toString(),
      slThung: sourceData.tongSlSp,
      note: sourceData.note ?? "",

      productCode: sourceData.tenSanPham,
      serialBox: firstBoxSerial || item.maPallet,
      qty: tongSoSanPhamTrongPallet,
      lot: lotNumber || item.maPallet,
      date: new Date().toLocaleDateString("vi-VN"),
      scannedBoxes: item.scannedBoxes,
      printStatus: item.printStatus ?? sourceData.printStatus,

      // ===== LẤY TỪ sourceData (đã được truyền từ component cha) =====
      productType: sourceData.productType ?? "Thành phẩm",
      version: sourceData.version ?? "",
      maSAP: sourceData.maSAP ?? sourceData.tenSanPham ?? "",
      woId: sourceData.woId ?? "",
      erpWo: sourceData.erpWo ?? "",
      maLenhSanXuat: sourceData.maLenhSanXuat ?? "",
      totalProductsOnPallet: totalProductsOnPallet,
    };

    console.log("=== Print Data ===");
    console.log("productType:", printData.productType);
    console.log("version:", printData.version);
    console.log("maSAP:", printData.maSAP);
    console.log("Full printData:", printData);

    this.openPrintDialog(printData);
  }
  onPrintAll(): void {
    const allPrintData: PrintPalletData[] = [];

    this.palletBoxItems.forEach((item, index) => {
      console.log(
        `Processing pallet ${index + 1}/${this.palletBoxItems.length}`,
      );

      const sourceData = this.isMultipleMode
        ? this.palletSources[item.parentPalletIndex ?? 0]
        : this.singlePalletData;

      if (!sourceData) {
        console.warn(`Skipping item ${index + 1} - no source data`);
        return;
      }
      const boxItemsToUse = sourceData.boxItems ?? this.boxItems;

      // ===== TÍNH TOÁN SỐ LƯỢNG THEO LOẠI SẢN PHẨM =====
      let tongSoSanPhamTrongPallet = 0;
      let soLuongSanPhamTrongMotThung = 0;
      let firstBoxSerial = "";
      let lotNumber = "";

      if (item.scannedBoxes && item.scannedBoxes.length > 0) {
        // THÀNH PHẨM
        if (sourceData.productType === "Thành phẩm") {
          item.scannedBoxes.forEach((scannedSerial, boxIndex) => {
            const trimmedSerial = scannedSerial.trim();

            for (const box of boxItemsToUse ?? []) {
              // Ưu tiên check subItems trước
              const subItem = box.subItems?.find(
                (sub: { maThung: string }) => sub.maThung === trimmedSerial,
              );
              if (subItem) {
                tongSoSanPhamTrongPallet += subItem.soLuong || 0;
                if (boxIndex === 0) {
                  soLuongSanPhamTrongMotThung = subItem.soLuong || 0;
                  firstBoxSerial = subItem.maThung;
                  lotNumber = box.lotNumber || "";
                }
                break;
              }

              // Nếu không phải subItem thì check box cha
              if (box.serialBox === trimmedSerial) {
                tongSoSanPhamTrongPallet += box.soLuongSp || 0;
                if (boxIndex === 0) {
                  soLuongSanPhamTrongMotThung = box.soLuongSp || 0;
                  firstBoxSerial = box.serialBox;
                  lotNumber = box.lotNumber || "";
                }
                break;
              }
            }
          });
        }
        // BÁN THÀNH PHẨM
        else if (sourceData.productType === "Bán thành phẩm") {
          item.scannedBoxes.forEach((scannedSerial, boxIndex) => {
            const trimmedSerial = scannedSerial.trim();

            // Tìm trong reelDataList (đã được truyền vào boxItems)
            const reel = boxItemsToUse.find(
              (r: any) => r.reelID === trimmedSerial,
            );

            if (reel) {
              if (boxIndex === 0) {
                soLuongSanPhamTrongMotThung = reel.initialQuantity || 0;
                firstBoxSerial = reel.reelID;
                lotNumber = reel.lot || "";
              }
              tongSoSanPhamTrongPallet += reel.initialQuantity || 0;
            } else {
              console.warn("Không tìm thấy reel:", trimmedSerial);
            }
          });
        }
      }
      const soThungDuKienNum = Number(item.tongSoThung ?? 0);
      const soLuongSpTrong1ThungNum = Number(soLuongSanPhamTrongMotThung ?? 0);
      // Tổng SP theo cấu hình (số thùng × SP/thùng) chỉ dùng cho Bán thành phẩm — giống "In tất cả"
      // ở màn chi tiết; Thành phẩm để trống → phiếu nội địa lấy tổng SP đã scan (soLuongCaiDatPallet)
      const totalProductsOnPallet =
        sourceData.productType === "Bán thành phẩm"
          ? soThungDuKienNum * soLuongSpTrong1ThungNum
          : undefined;
      const poKey = (sourceData.poNumber ?? "").trim().toUpperCase();
      let thuTuGiaPallet: number;
      if (poKey) {
        const current = this.data.poCounters?.get(poKey) ?? 0;
        const nextCounter = current + 1;
        this.data.poCounters?.set(poKey, nextCounter);
        thuTuGiaPallet = nextCounter;
      } else {
        thuTuGiaPallet = item.stt;
      }

      const printData: PrintPalletData = {
        // id từng pallet (pallet-infor-detail) — id nhóm chỉ là id pallet đầu → cập nhật trạng thái in sai
        id: item.id ?? sourceData.id,
        khachHang: sourceData.khachHang ?? "N/A",
        serialPallet: item.maPallet,
        tenSanPham: sourceData.tenSanPham,
        poNumber: sourceData.poNumber ?? "",
        itemNoSku: sourceData.noSKU ?? "",
        dateCode: sourceData.dateCode ?? "",
        soQdsx: sourceData.qdsx ?? "",
        ngaySanXuat: new Date(sourceData.createdAt).toLocaleDateString("vi-VN"),
        nguoiKiemTra: sourceData.nguoiKiemTra ?? "",
        ketQuaKiemTra: sourceData.ketQuaKiemTra ?? "",

        nganh: sourceData.branch ?? "",
        led2: sourceData.branch ?? "",
        to: sourceData.team ?? "",
        lpl2: sourceData.team ?? "",

        soLuongCaiDatPallet: tongSoSanPhamTrongPallet,
        // thuTuGiaPallet: thuTuGiaPallet,
        thuTuGiaPallet: item.thuTuPallet ?? sourceData.thuTuPallet ?? 1,
        soLuongBaoNgoaiThungGiaPallet: item.tongSoThung.toString(),
        slThung: sourceData.tongSlSp,
        note: sourceData.note ?? "",

        productCode: sourceData.tenSanPham,
        serialBox: firstBoxSerial || item.maPallet,
        qty: tongSoSanPhamTrongPallet,
        lot: lotNumber || item.maPallet,
        date: new Date().toLocaleDateString("vi-VN"),
        scannedBoxes: item.scannedBoxes,
        printStatus: item.printStatus ?? sourceData.printStatus,

        // ===== LẤY TỪ sourceData THAY VÌ this.warehouseNoteInfo =====
        productType: sourceData.productType ?? "Thành phẩm",
        version: sourceData.version ?? "",
        maSAP: sourceData.maSAP ?? sourceData.tenSanPham ?? "",
        woId: sourceData.woId ?? "",
        erpWo: sourceData.erpWo ?? "",
        maLenhSanXuat: sourceData.maLenhSanXuat ?? "",
        totalProductsOnPallet: totalProductsOnPallet,
      };

      console.log(`Added print data for pallet ${index + 1}:`, {
        serialPallet: printData.serialPallet,
        productType: printData.productType,
        qty: printData.qty,
        version: printData.version,
      });
      allPrintData.push(printData);
    });

    if (allPrintData.length === 0) {
      // console.error("No print data generated!");
      alert("Không có pallet nào để in!");
      return;
    }

    // Mở dialog với array
    this.openPrintDialog(allPrintData);
  }

  openScanDialog(item: PalletBoxItem): void {
    const sourceData = this.isMultipleMode
      ? this.palletSources[item.parentPalletIndex ?? 0]
      : this.singlePalletData;

    if (!sourceData) {
      return;
    }

    // Nếu chưa load global scanned boxes, load trước
    if (!this.globalScannedBoxesCache && !this.isLoadingGlobalScanned) {
      this.loadGlobalScannedBoxesThenOpenScan(item, sourceData);
    } else {
      // Đã có cache, mở dialog ngay
      this.openScanDialogWithData(item, sourceData);
    }
  }
  private loadGlobalScannedBoxesThenOpenScan(
    item: PalletBoxItem,
    sourceData: PalletDetailData,
  ): void {
    if (!sourceData.maLenhSanXuatId) {
      console.warn("Missing maLenhSanXuatId");
      this.openScanDialogWithData(item, sourceData);
      return;
    }

    this.isLoadingGlobalScanned = true;

    this.planningService
      .findWarehouseNoteWithChildren(sourceData.maLenhSanXuatId)
      .pipe(
        finalize(() => {
          this.isLoadingGlobalScanned = false;
        }),
      )
      .subscribe({
        next: (response) => {
          const data = response.body;
          const mappings = data?.serial_box_pallet_mappings || [];

          // Lọc ra các box có status = 1 (success) và chuẩn hóa
          const globalScanned = mappings
            .filter((m: any) => m.status === 1)
            .map((m: any) => this.normalizeCode(m.serial_box));

          // Cache lại
          this.globalScannedBoxesCache = new Set(globalScanned);

          console.log(
            `Loaded ${this.globalScannedBoxesCache.size} boxes đã scan trong toàn order`,
          );

          // Mở dialog với data
          this.openScanDialogWithData(item, sourceData);
        },
        error: (error) => {
          console.error("Error loading global scanned boxes:", error);
          // Vẫn mở dialog nhưng không có global cache
          this.globalScannedBoxesCache = new Set();
          this.openScanDialogWithData(item, sourceData);
        },
      });
  }

  // Mở dialog với data đã chuẩn bị
  private openScanDialogWithData(
    item: PalletBoxItem,
    sourceData: PalletDetailData,
  ): void {
    const scanData: PalletData = {
      id: item.maPallet,
      maPallet: item.maPallet,
      tenSanPham: sourceData.tenSanPham,
      qrCode: item.qrCode ?? item.maPallet,
      thungScan: item.thungScan,
      soThung: item.tongSoThung,
      maLenhSanXuatId: sourceData.maLenhSanXuatId ?? 0,
      validReelIds: sourceData.validReelIds ?? [],
      existingScannedGlobal: this.globalScannedBoxesCache ?? new Set(), // ===== TRUYỀN VÀO =====
      boxItems: sourceData.boxItems ?? [],
      locationCode: sourceData.locationCode,
    };

    console.log("Opening scan dialog with data:", {
      maPallet: scanData.maPallet,
      validReelIds: scanData.validReelIds?.length,
      existingScannedGlobal: scanData.existingScannedGlobal?.size,
    });

    const dialogRef = this.dialog.open(ScanPalletDialogComponent, {
      width: "100vw",
      height: "100vh",
      maxWidth: "100vw",
      maxHeight: "100vh",
      data: scanData,
      panelClass: "scan-dialog-panel",
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result: any) => {
      if (result) {
        // CẬP NHẬT PROGRESS VÀ SCANNED BOXES
        item.tienDoScan = result.progressPercent ?? 0;
        item.scannedBoxes =
          (result.scannedBoxes as Array<{ code: string }>)?.map(
            (box) => box.code,
          ) ?? [];

        console.log("Updated item:", {
          maPallet: item.maPallet,
          tienDoScan: item.tienDoScan,
          scannedBoxesCount: item.scannedBoxes?.length,
        });

        // CẬP NHẬT LẠI SOURCE DATA
        if (this.isMultipleMode && item.parentPalletIndex !== undefined) {
          const source = this.palletSources[item.parentPalletIndex];
          if (source.subItems) {
            const subItemIndex = source.subItems.findIndex(
              (sub) => sub.maPallet === item.maPallet,
            );
            if (subItemIndex > -1) {
              source.subItems[subItemIndex].tienDoScan =
                result.progressPercent ?? 0;
              source.subItems[subItemIndex].scannedBoxes = item.scannedBoxes;
            }
          }
        } else if (this.singlePalletData) {
          this.singlePalletData.tienDoScan = result.progressPercent ?? 0;
          this.singlePalletData.scannedBoxes = item.scannedBoxes;
        }

        // Refresh cache global scanned boxes sau khi scan xong
        if (sourceData.maLenhSanXuatId) {
          this.refreshGlobalScannedCache(sourceData.maLenhSanXuatId);
          this.loadPalletProgress(item, sourceData.maLenhSanXuatId);
        }
      }
    });
  }
  private refreshGlobalScannedCache(maLenhSanXuatId: number): void {
    this.planningService
      .findWarehouseNoteWithChildren(maLenhSanXuatId)
      .subscribe({
        next: (response) => {
          const data = response.body;
          const mappings = data?.serial_box_pallet_mappings || [];

          const globalScanned = mappings
            .filter((m: any) => m.status === 1)
            .map((m: any) => this.normalizeCode(m.serial_box));

          this.globalScannedBoxesCache = new Set(globalScanned);

          console.log(
            `🔄 Refreshed global cache: ${this.globalScannedBoxesCache.size} boxes`,
          );
        },
        error: (error) => {
          console.error("Error refreshing global cache:", error);
        },
      });
  }
  // Helper normalize code
  private normalizeCode(code: string | null | undefined): string {
    return (code ?? "").toString().trim().toUpperCase();
  }
  private initializeData(): void {
    // Extract box items from dialog data
    this.boxItems = this.data.boxItems ?? [];

    // Check if data has mode property (new format)
    if (this.hasMode(this.data)) {
      this.isMultipleMode = this.data.mode === "multiple";

      if (this.isMultipleMode && this.data.multipleData) {
        this.palletSources = this.data.multipleData;
      } else if (this.data.singleData) {
        this.singlePalletData = this.data.singleData;
        this.palletSources = [this.data.singleData];
      }
    } else {
      // Backward compatibility: old format (single mode)
      this.isMultipleMode = false;
      this.singlePalletData = this.data as PalletDetailData;
      this.palletSources = [this.singlePalletData];
    }
    console.log("Dialog init data:", this.data);
    console.log("palletSources (from data):", this.palletSources);
    console.log("palletBoxItems (initial):", this.palletBoxItems);
  }

  private hasMode(data: any): data is MultiPalletDialogData {
    return "mode" in data;
  }
  private openPrintDialog(data: PrintPalletData | PrintPalletData[]): void {
    const printRef = this.dialog.open(PrintPalletDialogComponent, {
      width: "100vw",
      height: "100vh",
      maxWidth: "100vw",
      maxHeight: "100vh",
      panelClass: "print-dialog-fullscreen",
      data: data,
    });
    const printInstance = printRef.componentInstance;
    printRef.afterClosed().subscribe(() => {
      if (!printInstance.hasPrinted) {
        return;
      }
      this.hasPrinted = true;
      const printedSerials = new Set(
        (Array.isArray(data) ? data : [data])
          .filter((d) => d.printStatus)
          .map((d) => d.serialPallet),
      );
      this.palletBoxItems.forEach((item) => {
        if (printedSerials.has(item.maPallet)) {
          item.printStatus = true;
        }
      });
    });
  }

  private loadPalletBoxItems(): void {
    this.palletBoxItems = [];
    let globalStt = 1;

    this.palletSources.forEach((source, sourceIndex) => {
      console.log(` Processing source ${sourceIndex + 1}:`, {
        serialPallet: source.serialPallet,
        tienDoScan: source.tienDoScan,
        scannedBoxes: source.scannedBoxes?.length,
        subItems: source.subItems?.length,
      });

      if (source.subItems && source.subItems.length > 0) {
        // ===== CÓ SUB-PALLETS =====
        source.subItems.forEach((subItem, subIndex) => {
          //CHECK: subItem đã có dữ liệu chưa?
          const hasTienDo =
            typeof subItem.tienDoScan === "number" && subItem.tienDoScan > 0;
          const hasBoxes =
            Array.isArray(subItem.scannedBoxes) &&
            subItem.scannedBoxes.length > 0;

          console.log(`  📋 SubItem ${subIndex + 1}:`, {
            maPallet: subItem.maPallet,
            hasTienDo,
            tienDoScan: subItem.tienDoScan,
            hasBoxes,
            scannedBoxesCount: subItem.scannedBoxes?.length,
          });

          const item: PalletBoxItem = {
            ...subItem,
            id: subItem.id,
            stt: globalStt++,
            parentPalletIndex: sourceIndex,
            tenSanPham: source.tenSanPham,
            noSKU: source.noSKU,
            thuTuPallet: subItem.thuTuPallet ?? source.thuTuPallet ?? 1,

            //SỬ DỤNG DỮ LIỆU ĐÃ CÓ, KHÔNG GHI ĐÈ
            scannedBoxes: subItem.scannedBoxes ?? [],
            tienDoScan: subItem.tienDoScan ?? 0, // ← GIỮ NGUYÊN giá trị đã load
          };

          this.palletBoxItems.push(item);

          // CHỈ LOAD KHI CHƯA CÓ DỮ LIỆU
          if (!hasTienDo && !hasBoxes && source.maLenhSanXuatId) {
            console.log(`  🔄 Loading progress for ${subItem.maPallet}...`);
            this.loadPalletProgress(item, source.maLenhSanXuatId);
          } else {
            console.log(` Using existing progress for ${subItem.maPallet}`);
          }
        });
      } else {
        // ===== KHÔNG CÓ SUB-PALLETS =====
        const hasTienDo =
          typeof source.tienDoScan === "number" && source.tienDoScan > 0;
        const hasBoxes =
          Array.isArray(source.scannedBoxes) && source.scannedBoxes.length > 0;

        // console.log(`  📋 Direct pallet:`, {
        //   serialPallet: source.serialPallet,
        //   hasTienDo,
        //   tienDoScan: source.tienDoScan,
        //   hasBoxes,
        //   scannedBoxesCount: source.scannedBoxes?.length,
        // });

        const item: PalletBoxItem = {
          id: source.id,
          stt: globalStt++,
          maPallet: source.serialPallet,
          qrCode: source.serialPallet,
          tongSoThung: source.tongSoThung ?? 0,
          thungScan: source.thungScan,
          sucChua: `${source.tongSoThung ?? 0} thùng`,
          parentPalletIndex: sourceIndex,
          tenSanPham: source.tenSanPham,
          noSKU: source.noSKU,
          thuTuPallet: source.thuTuPallet ?? 1,
          printStatus: source.printStatus,

          // SỬ DỤNG DỮ LIỆU ĐÃ CÓ TỪ SOURCE
          scannedBoxes: source.scannedBoxes ?? [],
          tienDoScan: source.tienDoScan ?? 0, // ← GIỮ NGUYÊN giá trị đã load
        };

        this.palletBoxItems.push(item);

        // CHỈ LOAD KHI CHƯA CÓ DỮ LIỆU
        if (!hasTienDo && !hasBoxes && source.maLenhSanXuatId) {
          console.log(` Loading progress for ${source.serialPallet}...`);
          this.loadPalletProgress(item, source.maLenhSanXuatId);
        } else {
          console.log(` Using existing progress for ${source.serialPallet}`);
        }
      }
    });

    this.totalItems = this.palletBoxItems.length;

    console.log(` SUMMARY:`);
    console.log(`  Total pallets: ${this.palletBoxItems.length}`);
    console.log(
      `  Pallets with progress:`,
      this.palletBoxItems.filter((p) => (p.tienDoScan ?? 0) > 0).length,
    );
    console.log(` loadPalletBoxItems() completed`);
  }

  private updatePaginatedItems(): void {
    const startIndex = this.pageIndex * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedItems = this.palletBoxItems.slice(startIndex, endIndex);
  }

  private loadPalletProgress(
    item: PalletBoxItem,
    maLenhSanXuatId: number,
  ): void {
    if (!item.maPallet) {
      console.warn(" Missing maPallet, cannot load progress");
      return;
    }

    // Set loading state
    this.isLoadingProgress[item.maPallet] = true;

    // Gọi API lấy danh sách box đã scan cho pallet này
    this.planningService
      .getMappings(item.maPallet)
      .pipe(
        finalize(() => {
          this.isLoadingProgress[item.maPallet] = false;
          this.updatePaginatedItems(); // Refresh UI
        }),
      )
      .subscribe({
        next: (mappings) => {
          // Lọc ra các box có status = 1 (success)
          const successMappings = mappings.filter((m) => m.status === 1);

          // Update tiến độ
          item.tienDoScan = successMappings.length;
          item.scannedBoxes = successMappings.map((m) => m.serial_box);

          console.log(
            ` Pallet ${item.maPallet}: ${item.tienDoScan}/${item.thungScan} thùng đã scan`,
          );
        },
        error: (error) => {
          // 404 = chưa có box nào được scan → OK
          if (error.status === 404) {
            console.log(` Pallet ${item.maPallet}: Chưa có box nào được scan`);
            item.tienDoScan = 0;
            item.scannedBoxes = [];
          } else {
            console.error(
              `Error loading progress for ${item.maPallet}:`,
              error,
            );
            item.tienDoScan = 0;
          }
        },
      });
  }
  private deletePallet(palletId: number, item: PalletBoxItem): void {
    const loadingSnackBar = this.snackBar.open("Đang xóa pallet...", "", {
      duration: 0,
    });

    this.planningService.deletePalletDetail(palletId).subscribe({
      next: () => {
        loadingSnackBar.dismiss();

        console.log("Delete API successful, updating UI...");
        console.log("Before delete:", {
          palletBoxItems: this.palletBoxItems.length,
          palletSources: this.palletSources.length,
          item: {
            maPallet: item.maPallet,
            parentIndex: item.parentPalletIndex,
            id: item.id,
          },
        });

        // ===== BƯỚC 1: XÓA KHỎI palletBoxItems =====
        const itemIndex = this.palletBoxItems.findIndex(
          (p) => p.maPallet === item.maPallet,
        );

        if (itemIndex > -1) {
          console.log(`  ✓ Removing from palletBoxItems at index ${itemIndex}`);
          this.palletBoxItems.splice(itemIndex, 1);

          // Cập nhật lại STT
          this.palletBoxItems.forEach((p, idx) => {
            p.stt = idx + 1;
          });
        }

        // ===== BƯỚC 2: XÓA KHỎI palletSources =====
        if (this.isMultipleMode && item.parentPalletIndex !== undefined) {
          const parentIndex = item.parentPalletIndex;
          const source = this.palletSources[parentIndex];

          if (!source) {
            console.warn(` Source not found at index ${parentIndex}`);
          } else if (source.subItems && source.subItems.length > 0) {
            // ===== CÓ SUBITEMS - XÓA SUBITEM =====
            const subIndex = source.subItems.findIndex(
              (sub) => sub.maPallet === item.maPallet,
            );

            if (subIndex > -1) {
              console.log(
                `  ✓ Removing subItem at palletSources[${parentIndex}].subItems[${subIndex}]`,
              );
              source.subItems.splice(subIndex, 1);

              // NẾU HẾT SUBITEM, XÓA LUÔN PARENT SOURCE
              if (source.subItems.length === 0) {
                console.log(
                  ` No more subItems, removing parent source at index ${parentIndex}`,
                );
                this.palletSources.splice(parentIndex, 1);

                // CẬP NHẬT parentPalletIndex CHO CÁC ITEM CÒN LẠI
                this.palletBoxItems.forEach((p) => {
                  if (
                    p.parentPalletIndex !== undefined &&
                    p.parentPalletIndex > parentIndex
                  ) {
                    const oldIndex = p.parentPalletIndex;
                    p.parentPalletIndex--;
                    console.log(
                      `    Updated item ${p.maPallet}: parentIndex ${oldIndex} -> ${p.parentPalletIndex}`,
                    );
                  }
                });
              }
            } else {
              console.warn(
                ` SubItem not found with maPallet: ${item.maPallet}`,
              );
            }
          } else {
            // ===== KHÔNG CÓ SUBITEMS - XÓA TRỰC TIẾP SOURCE =====
            console.log(`  ✓ Removing direct source at index ${parentIndex}`);
            this.palletSources.splice(parentIndex, 1);

            // CẬP NHẬT parentPalletIndex CHO CÁC ITEM CÒN LẠI
            this.palletBoxItems.forEach((p) => {
              if (
                p.parentPalletIndex !== undefined &&
                p.parentPalletIndex > parentIndex
              ) {
                p.parentPalletIndex--;
              }
            });
          }
        } else if (this.singlePalletData) {
          // ===== SINGLE MODE =====
          console.log("  ✓ Single mode - clearing singlePalletData");
          this.singlePalletData = undefined;

          // XÓA KHỎI palletSources LUÔN
          if (this.palletSources.length > 0) {
            this.palletSources = [];
          }
        }

        console.log("After delete:", {
          palletBoxItems: this.palletBoxItems.length,
          palletSources: this.palletSources.length,
          remainingSources: this.palletSources.map((s) => ({
            serial: s.serialPallet,
            subItemsCount: s.subItems?.length ?? 0,
          })),
        });

        // ===== BƯỚC 3: CẬP NHẬT PAGINATION =====
        this.totalItems = this.palletBoxItems.length;

        const maxPageIndex = Math.max(
          0,
          Math.ceil(this.totalItems / this.pageSize) - 1,
        );
        if (this.pageIndex > maxPageIndex) {
          this.pageIndex = maxPageIndex;
          console.log(`  ✓ Adjusted pageIndex to ${this.pageIndex}`);
        }

        this.updatePaginatedItems();

        // ===== BƯỚC 4: THÔNG BÁO =====
        this.snackBar.open(
          `✓ Đã xóa pallet "${item.maPallet}" thành công`,
          "Đóng",
          {
            duration: 3000,
            panelClass: ["success-snackbar"],
          },
        );

        // ===== BƯỚC 5: ĐÓNG DIALOG NẾU HẾT =====
        if (this.palletBoxItems.length === 0) {
          console.log(" No items left, closing dialog...");
          this.snackBar.open("Đã xóa tất cả pallet. Đóng cửa sổ...", "Đóng", {
            duration: 2000,
          });

          setTimeout(() => {
            this.dialogRef.close({
              deleted: true,
              allDeleted: true,
              remainingCount: 0,
              remainingSources: this.palletSources, // TRUYỀN RA
            });
          }, 2000);
        }
      },
      error: (error) => {
        loadingSnackBar.dismiss();
        console.error("Delete API failed:", error);

        // XỬ LÝ 404/500 - Entity đã bị xóa
        if (error.status === 404 || error.status === 500) {
          const errorDetail = error?.error?.detail || "";

          if (
            errorDetail.includes("No class") ||
            errorDetail.includes("exists!")
          ) {
            console.warn(" Entity already deleted, cleaning up UI...");

            // Cleanup UI như thành công
            const itemIndex = this.palletBoxItems.findIndex(
              (p) => p.maPallet === item.maPallet,
            );

            if (itemIndex > -1) {
              this.palletBoxItems.splice(itemIndex, 1);

              // XÓA KHỎI palletSources
              if (item.parentPalletIndex !== undefined) {
                const source = this.palletSources[item.parentPalletIndex];
                if (source?.subItems) {
                  const subIndex = source.subItems.findIndex(
                    (sub) => sub.maPallet === item.maPallet,
                  );
                  if (subIndex > -1) {
                    source.subItems.splice(subIndex, 1);

                    if (source.subItems.length === 0) {
                      this.palletSources.splice(item.parentPalletIndex, 1);
                    }
                  }
                } else {
                  this.palletSources.splice(item.parentPalletIndex, 1);
                }
              }

              this.totalItems = this.palletBoxItems.length;
              this.updatePaginatedItems();
            }

            this.snackBar.open(
              `Pallet "${item.maPallet}" đã bị xóa trước đó. Đã cập nhật giao diện.`,
              "Đóng",
              {
                duration: 3000,
                panelClass: ["warning-snackbar"],
              },
            );

            return;
          }
        }

        // Lỗi khác
        const errorMsg =
          error?.error?.detail ||
          error?.error?.message ||
          error?.message ||
          "Không xác định";
        this.snackBar.open(`Lỗi xóa pallet: ${errorMsg}`, "Đóng", {
          duration: 5000,
          panelClass: ["error-snackbar"],
        });
      },
    });
  }
}

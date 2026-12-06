import { ChangeDetectorRef, Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  MatDialogModule,
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialog,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { QRCodeComponent } from "angularx-qrcode";
import jsPDF from "jspdf";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import html2canvas from "html2canvas";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { FormsModule } from "@angular/forms";
import { PalletDialogItem } from "../wms-approve-dialog/wms-approve-dialog.component";
import { firstValueFrom } from "rxjs";
import { PlanningWorkOrderService } from "../service/planning-work-order.service";
import { PalletService, PrintPalletData } from "../service/pallet.service";
import { MatSnackBar } from "@angular/material/snack-bar";
import { AccountService } from "app/core/auth/account.service";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import QRCode from "qrcode";
import { ROBOTO_FONT } from "./roboto-font";
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from "../confirm-dialog/confirm-dialog.component";

interface PrintPage {
  left: PrintPalletData;
  right?: PrintPalletData;
}
interface DomesticA4Sheet {
  row1: PrintPage;
  row2?: PrintPage;
}
@Component({
  selector: "jhi-print-pallet-dialog",
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    QRCodeComponent,
    MatInputModule,
    MatProgressBarModule,
    FormsModule,
    MatButtonToggleModule,
  ],
  templateUrl: "./print-pallet-dialog.component.html",
  styleUrls: ["./print-pallet-dialog.component.scss"],
})
export class PrintPalletDialogComponent implements OnInit {
  pallets: PrintPalletData[] = [];
  pages: PrintPage[] = [];
  totalPages = 0;
  // true khi đã cập nhật trạng thái in thành công, để màn hình cha tải lại
  hasPrinted = false;
  displayPages: PrintPage[] = [];
  domesticA4Sheets: DomesticA4Sheet[] = [];
  isMultiMode = false;
  paperSize: "A4" | "A5" = "A4";
  printMode: "export" | "domestic" = "export";
  domesticPaperSize: "A4" | "A5" = "A4";
  isLoadingPdf = false;
  progressPdf = 0;
  unprintedPages: PrintPage[] = [];
  private readonly PRINT_MODE_KEY = "print-pallet-mode";
  private readonly DOMESTIC_PAPER_KEY = "print-domestic-paper";
  private readonly PAPER_SIZE_STORAGE_KEY = "print-pallet-paper-size";
  private pdfRenderLogs: {
    pageIndex: number;
    palletId?: string | number;
    startAt: string;
    renderedAt: string;
    durationMs: number;
  }[] = [];
  constructor(
    public dialogRef: MatDialogRef<PrintPalletDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PrintPalletData | PrintPalletData[],
    private cdr: ChangeDetectorRef,
    private planningService: PlanningWorkOrderService,
    private palletService: PalletService,
    private snackBar: MatSnackBar,
    private accountService: AccountService,
    private dialog: MatDialog,
  ) {
    console.log("PrintPalletDialog constructor");
  }

  ngOnInit(): void {
    this.loadPaperSizePreference();
    this.loadPrintModePreference();
    this.initializePallets();
    this.createPages();
    setTimeout(() => {
      this.debugPrintData();
    }, 500);
  }

  initializePallets(): void {
    if (Array.isArray(this.data)) {
      this.pallets = this.data;
      this.isMultiMode = true;
      console.log(`Multi-mode: ${this.pallets.length} pallets`);
    } else {
      this.pallets = [this.data];
      this.isMultiMode = false;
      console.log("Single-mode: 1 pallet");
    }

    if (this.pallets.length === 0) {
      console.error("No pallets to print!");
    }
  }

  createPages(): void {
    this.pages = [];
    this.domesticA4Sheets = [];

    if (this.printMode === "domestic" && this.domesticPaperSize === "A4") {
      // Tạo rows: mỗi row = 2 phiếu cạnh nhau
      const rows: PrintPage[] = [];
      for (let i = 0; i < this.pallets.length; i += 2) {
        rows.push({
          left: this.pallets[i],
          right: this.pallets[i + 1] || undefined,
        });
      }
      // Gom 2 rows thành 1 tờ A4
      for (let i = 0; i < rows.length; i += 2) {
        this.domesticA4Sheets.push({
          row1: rows[i],
          row2: rows[i + 1] || undefined,
        });
      }
      this.displayPages = rows;
      this.totalPages = this.domesticA4Sheets.length;
    } else {
      const twoPerPage =
        this.printMode === "domestic"
          ? this.domesticPaperSize === "A5"
          : this.paperSize === "A4";

      if (twoPerPage) {
        for (let i = 0; i < this.pallets.length; i += 2) {
          this.pages.push({
            left: this.pallets[i],
            right: this.pallets[i + 1] || undefined,
          });
        }
      } else {
        for (let i = 0; i < this.pallets.length; i++) {
          this.pages.push({ left: this.pallets[i], right: undefined });
        }
      }
      this.totalPages = this.pages.length;
      this.displayPages = [...this.pages];
    }
  }

  onPaperSizeChange(): void {
    console.log(`Paper size changed to: ${this.paperSize}`);

    // Lưu vào localStorage
    try {
      localStorage.setItem(this.PAPER_SIZE_STORAGE_KEY, this.paperSize);
      console.log(`Saved to localStorage: ${this.paperSize}`);

      // Verify save
      const saved = localStorage.getItem(this.PAPER_SIZE_STORAGE_KEY);
      console.log(`Verified saved value: ${saved}`);
    } catch (error) {
      console.error("Error saving to localStorage:", error);
    }

    this.createPages();
    this.cdr.detectChanges();
  }

  debugPrintData(): void {
    console.log("\n===== PRINT DIALOG DATA =====");
    console.log(`Mode: ${this.isMultiMode ? "MULTI" : "SINGLE"}`);
    console.log(`Paper Size: ${this.paperSize}`);
    console.log(`Total pallets: ${this.pallets.length}`);
    console.log(`Total pages: ${this.totalPages}`);
    console.log("=====================================\n");
  }
  isNotScanned(pallet: PrintPalletData): boolean {
    return pallet.serialPallet === pallet.serialBox;
  }
  getWatermarkText(pallet: PrintPalletData): string {
    if (pallet.printStatus) {
      return "ĐÃ IN";
    }
    if (this.isNotScanned(pallet)) {
      return "CHƯA SCAN";
    }
    return "";
  }

  /**
   * Cỡ chữ (pt) cho Item No/SKU và Date Code: tối đa 30pt (bằng PO), tự giảm khi
   * chuỗi dài để luôn nằm gọn 1 dòng trong ô (~58mm), không làm phiếu tràn sang trang 2.
   */
  getBigFontSize(value?: string | null): number {
    const len = (value ?? "").length;
    if (!len) {
      return 30;
    }
    const ptByWidth = Math.floor(58 / (len * 0.6 * 0.3528));
    return Math.max(8, Math.min(30, ptByWidth));
  }

  shouldShowWatermark(pallet: PrintPalletData): boolean {
    return pallet.printStatus === true || this.isNotScanned(pallet);
  }
  /**
   * ===== PRINT WITH QR CODE CONVERSION =====
   * Đợi QR render xong → Convert canvas to image TRƯỚC KHI clone
   */
  async onPrint(): Promise<void> {
    if (this.printMode === "domestic") {
      await this.onPrintDomestic();
      return;
    }
    const unprintedPallets = this.pallets.filter(
      // (p) => !p.printStatus && !this.isNotScanned(p),
      (p) => !this.isNotScanned(p),
    );

    if (unprintedPallets.length === 0) {
      this.snackBar.open(
        "Không có phiếu nào cần in!(Các phiếu đã in hoặc chưa scan sẽ không được in)",
        "Đóng",
        { duration: 3000 },
      );
      return;
    }

    // Tạo pages tạm thời chỉ với phiếu chưa in
    const tempPages: PrintPage[] = [];
    if (this.paperSize === "A4") {
      for (let i = 0; i < unprintedPallets.length; i += 2) {
        tempPages.push({
          left: unprintedPallets[i],
          right: unprintedPallets[i + 1] || undefined,
        });
      }
    } else {
      for (let i = 0; i < unprintedPallets.length; i++) {
        tempPages.push({
          left: unprintedPallets[i],
          right: undefined,
        });
      }
    }

    // Lưu displayPages gốc
    const originalPages = this.displayPages;

    // Thay thế tạm thời bằng pages chưa in
    this.displayPages = tempPages;
    this.cdr.detectChanges();

    // Đợi render
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const printArea = document.querySelector(".print-content") as HTMLElement;
    if (!printArea) {
      this.displayPages = originalPages;
      this.cdr.detectChanges();
      return;
    }

    const originalCanvases = Array.from(printArea.querySelectorAll("canvas"));
    const imageDataList: Array<{
      canvas: HTMLCanvasElement;
      dataUrl: string;
      parent: Node;
    }> = [];

    // Convert all canvas to data URLs
    for (const canvas of originalCanvases) {
      try {
        if (canvas.width === 0 || canvas.height === 0) {
          console.warn("Empty canvas detected, skipping");
          continue;
        }

        const dataUrl = canvas.toDataURL("image/png");
        if (canvas.parentNode) {
          imageDataList.push({ canvas, dataUrl, parent: canvas.parentNode });
        }
      } catch (err) {
        console.error("Canvas conversion failed:", err);
      }
    }

    // Replace canvas with img temporarily
    const tempImages: HTMLImageElement[] = [];
    imageDataList.forEach(({ canvas, dataUrl, parent }) => {
      const img = document.createElement("img");
      img.src = dataUrl;
      img.width = canvas.width;
      img.height = canvas.height;
      img.style.cssText = canvas.style.cssText;
      img.className = canvas.className;

      parent.replaceChild(img, canvas);
      tempImages.push(img);
    });

    // Chờ IMG load xong
    await Promise.all(
      tempImages.map((img) => {
        if (img.complete) {
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }),
    );

    // Clone sau khi đã có image
    const clone = printArea.cloneNode(true) as HTMLElement;
    const palletCards = Array.from(
      clone.querySelectorAll(".pallet-card"),
    ) as HTMLElement[];
    if (palletCards.length > 0 && !clone.querySelector(".print-page")) {
      const pagesHtml = palletCards
        .map((card) => `<div class="print-page">${card.outerHTML}</div>`)
        .join("\n");
      clone.innerHTML = pagesHtml;
    }

    // Restore canvas
    imageDataList.forEach(({ canvas, parent }, index) => {
      const img = tempImages[index];
      parent.replaceChild(canvas, img);
    });

    // Khôi phục displayPages gốc ngay sau khi clone xong
    this.displayPages = originalPages;
    this.cdr.detectChanges();

    // Collect styles
    let styles = "";
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        if (sheet.cssRules) {
          for (const rule of Array.from(sheet.cssRules)) {
            styles += rule.cssText + "\n";
          }
        }
      } catch (e) {
        // Cross-origin stylesheet - skip
      }
    }

    // Tạo print HTML
    const isA5 = this.paperSize === "A5";
    const printHTML = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <title>Phiếu Thông Tin Pallet - ${this.paperSize}</title>
        <style>
          ${styles}
          
          /* Reset */
          * { 
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: 148.5mm !important;
            height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            zoom: 1 !important;
            -webkit-transform: none !important;
          }
          body { 
            margin: 0 !important;
            padding: 0 !important;
            background: white;
            font-family: Arial, sans-serif;
          }
          
          /* Print Content */
          .print-content { 
            width: 148.5mm !important;
            margin: 0 !important;
            padding: 0 !important;
            display: block !important;
          }
          
          /* Print Page - A4 Mode */
          ${
            !isA5
              ? `
          .print-page {
            width: 297mm !important;
            height: 210mm !important;
            display: flex !important;
            flex-direction: row !important;
            gap: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-after: always !important;
            page-break-inside: avoid !important;
          }
          
          .pallet-card {
            width: 148.5mm !important;
            height: 208mm !important;
            padding: 8mm !important;
            margin: 0 !important;
          }
          `
              : ""
          }
          
          /* Print Page - A5 Mode */
          ${
            isA5
              ? `
          .print-page {
            width: 148.5mm !important;
  height: 210mm !important;
  margin: 0 !important;
  padding: 0 !important;
  page-break-after: always !important;
  page-break-inside: avoid !important;
  box-sizing: border-box !important;
  display: block !important;
          }
          
         .pallet-card {
            width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 8mm !important; /* lề nội bộ nếu cần */
  box-sizing: border-box !important;
  background: white !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: flex-start !important;
          }
          `
              : ""
          }
          
          .print-page:last-child { 
            page-break-after: avoid !important;
          }
          
          /* Pallet Card */
          .pallet-card {
            border: 2px solid #000 !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            background: white !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
          }
          
          /* QR Code Wrapper */
          .qr-code-wrapper {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: white !important;
            border: 2px solid #000 !important;
          }
          .watermark-overlay {
            display: none !important;
          }
          .qr-code-wrapper img {
            display: block !important;
            max-width: 100% !important;
            max-height: 100% !important;
            object-fit: contain !important;
          }
          
          /* Force Colors */
          * { 
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          
          /* Page Setup */
          @page {
            size: ${isA5 ? "A5 portrait" : "A4 landscape"};
            margin: 0 !important;
          }
        </style>
      </head>
      <body>
        <div class="print-content ${isA5 ? "a5-mode" : ""}">
          ${clone.innerHTML}
        </div>
        
       <script>
        (function() {
          function mmToPx(mm) { return mm * (96 / 25.4); } // ~3.7795 px/mm

          const isA5 = ${isA5 ? "true" : "false"};
          const targetWidthMm = isA5 ? 148.5 : 297;
          const targetHeightMm = isA5 ? 210 : 210;
          const targetWidthPx = mmToPx(targetWidthMm);
          const targetHeightPx = mmToPx(targetHeightMm);

          // CHỈ DÙNG CHO A5: đặt theo thực tế bạn thấy vừa khít
          const scaleAdjustmentA5 = 0.565; // bạn đã thử và thấy vừa
          const scaleAdjustmentA4 = 1;    // A4 không scale

          function getAvailableWidth() {
            return document.documentElement.clientWidth || window.innerWidth || targetWidthPx;
          }

          function applyScaleAndPrint() {
            const content = document.querySelector('.print-content');
            const firstPage = document.querySelector('.print-page') || content;
            if (!content || !firstPage) {
              console.warn('No print content/pages found, printing raw');
              window.print();
              return;
            }

            // Thiết lập cơ sở để layout ổn định
            document.documentElement.style.width = targetWidthPx + 'px';
            document.documentElement.style.height = targetHeightPx + 'px';
            document.body.style.width = targetWidthPx + 'px';
            document.body.style.height = 'auto';
            document.body.style.margin = '0';

            // Đo kích thước thực tế của một print-page
            const pageRect = firstPage.getBoundingClientRect();
            const contentWidth = pageRect.width || firstPage.offsetWidth || targetWidthPx;

            // Đo vùng in khả dụng
            const availableWidth = getAvailableWidth();

            // Tính scale cơ bản
            let scale = availableWidth / contentWidth;

            // Áp adjustment riêng cho A5, A4 giữ 1
            const adjustment = isA5 ? scaleAdjustmentA5 : scaleAdjustmentA4;
            scale = scale * adjustment;

            // Nếu là A4, reset mọi transform để giữ nguyên hiển thị
            if (!isA5) {
              content.style.transform = '';
              content.style.transformOrigin = '';
              content.style.width = contentWidth + 'px';
            } else {
              // A5: áp transform
              if (!isFinite(scale) || scale <= 0) scale = 1;
              // giới hạn nếu cần
              scale = Math.min(Math.max(scale, 0.2), 3);
              content.style.transformOrigin = 'top left';
              content.style.transform = 'scale(' + scale + ')';
              content.style.width = contentWidth + 'px';
            }

            console.log('print debug:', { isA5, targetWidthPx, contentWidth, availableWidth, scale, adjustment });

            // In sau delay nhỏ để transform áp dụng
            setTimeout(() => window.print(), 250);
          }

          // Chờ ảnh load xong rồi scale + print
          window.onload = function() {
            const imgs = Array.from(document.images);
            if (imgs.length === 0) {
              setTimeout(applyScaleAndPrint, 100);
              return;
            }
            Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })))
              .then(() => setTimeout(applyScaleAndPrint, 120));
          };

          window.onafterprint = function() { window.close(); };
        })();
      </script>

      </body>
      </html>
    `;

    // ===== BƯỚC 8: MỞ PRINT WINDOW =====
    console.log("Opening print window...");
    const printWindow = window.open("", "_blank", "width=1200,height=900");

    if (printWindow) {
      printWindow.document.write(printHTML);
      printWindow.document.close();
      console.log("Print window opened successfully");

      // Khi popup đóng thì gửi message về app chính
      printWindow.onunload = () => {
        window.postMessage({ type: "PRINT_DONE" }, window.location.origin);
      };

      // Lắng nghe message trong app chính
      const handler = (event: MessageEvent): void => {
        if (event.origin !== window.location.origin) {
          return;
        }
        if (event.data?.type === "PRINT_DONE") {
          const dialogData: ConfirmDialogData = {
            title: "Bạn đã in chưa?",
            message: "Chọn Xong để cập nhật trạng thái!",
            confirmText: "Xong",
            cancelText: "Hủy",
            type: "info",
          };

          const dialogRef = this.dialog.open(ConfirmDialogComponent, {
            width: "500px",
            data: dialogData,
            disableClose: false,
          });

          dialogRef.afterClosed().subscribe((confirmed: boolean) => {
            if (confirmed) {
              void this.updatePrintStatusAfterPrint(unprintedPallets);
            }
          });

          // bỏ listener sau khi xử lý
          window.removeEventListener("message", handler);
        }
      };
      window.addEventListener("message", handler);
    } else {
      alert("Vui lòng cho phép popup để in!");
    }
  }

  onClose(): void {
    console.log("Closing print dialog");
    this.dialogRef.close();
  }
  async onExportPdf(): Promise<void> {
    this.isLoadingPdf = true;
    this.progressPdf = 0;

    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));

    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào cần xuất PDF!", "Đóng", {
        duration: 3000,
      });
      this.isLoadingPdf = false;
      return;
    }

    // Tạo pages
    const tempPages: PrintPage[] = [];
    if (this.paperSize === "A4") {
      for (let i = 0; i < unprintedPallets.length; i += 2) {
        tempPages.push({
          left: unprintedPallets[i],
          right: unprintedPallets[i + 1] || undefined,
        });
      }
    } else {
      for (let i = 0; i < unprintedPallets.length; i++) {
        tempPages.push({
          left: unprintedPallets[i],
          right: undefined,
        });
      }
    }

    const originalPages = this.displayPages;
    this.displayPages = tempPages;
    this.cdr.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 100));
    await this.convertQRCodesToImages();

    const printContent = document.querySelector(".print-content");
    printContent?.classList.add("exporting-pdf");

    // Ẩn watermark
    const watermarkEls = Array.from(
      document.querySelectorAll(".watermark-overlay"),
    ) as HTMLElement[];
    const watermarkDisplays: string[] = [];
    watermarkEls.forEach((el, idx) => {
      watermarkDisplays[idx] = el.style.display;
      el.style.display = "none";
    });

    try {
      const isA5 = this.paperSize === "A5";
      const pdf = new jsPDF(
        isA5 ? "portrait" : "landscape",
        "mm",
        isA5 ? [148, 210] : [297, 210],
      );

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const pageElements = Array.from(
        document.querySelectorAll(".print-page"),
      ) as HTMLElement[];

      console.log(`Exporting ${pageElements.length} pages...`);

      // ========== TỐI ƯU CHÍNH: Giảm scale và tăng batch size ==========
      const BATCH_SIZE = 10; // Tăng từ 5 lên 10
      const SCALE = 1.2; // Giảm từ 1.5 xuống 1.2 (vẫn đủ rõ)
      const JPEG_QUALITY = 0.75; // Cố định quality

      // Pre-optimize tất cả cards một lần
      const allCards = document.querySelectorAll(
        ".pallet-card",
      ) as NodeListOf<HTMLElement>;
      allCards.forEach((card) => {
        card.style.boxShadow = "none";
        card.style.transform = "none";
        card.style.transition = "none"; // Tắt animation
      });

      for (
        let batchStart = 0;
        batchStart < pageElements.length;
        batchStart += BATCH_SIZE
      ) {
        const batchEnd = Math.min(batchStart + BATCH_SIZE, pageElements.length);
        const batch = pageElements.slice(batchStart, batchEnd);
        // ========== CÁCH 1: Chụp song song với timeout ngắn ==========
        const canvasPromises = batch.map((pageEl) =>
          html2canvas(pageEl, {
            scale: SCALE,
            useCORS: true,
            logging: false,
            backgroundColor: "#ffffff",
            imageTimeout: 5000,
            allowTaint: false,
            removeContainer: true,
            foreignObjectRendering: false,
            windowWidth: pageEl.scrollWidth,
            windowHeight: pageEl.scrollHeight,
          }),
        );

        const canvases = await Promise.all(canvasPromises);

        // Thêm vào PDF
        for (let i = 0; i < canvases.length; i++) {
          const pageIndex = batchStart + i;

          if (pageIndex > 0) {
            pdf.addPage(
              isA5 ? [148, 210] : [297, 210],
              isA5 ? "portrait" : "landscape",
            );
          }

          const canvas = canvases[i];
          const pageEl = batch[i];
          const cards = pageEl.querySelectorAll(".pallet-card");

          // Nén JPEG cố định
          const imgData = canvas.toDataURL("image/jpeg", JPEG_QUALITY);

          if (cards.length === 1 && this.paperSize === "A4") {
            // 1 phiếu A4 - vẽ nửa trang
            pdf.addImage(imgData, "JPEG", 0, 0, pageWidth / 2, pageHeight);
          } else {
            // Full page với tỉ lệ đúng
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const ratio = Math.min(
              pageWidth / imgWidth,
              pageHeight / imgHeight,
            );
            const pdfWidth = imgWidth * ratio;
            const pdfHeight = imgHeight * ratio;

            pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
          }

          // Giải phóng memory ngay lập tức
          canvas.width = 0;
          canvas.height = 0;
          canvas.remove();
        }

        // Update progress
        this.progressPdf = Math.round((batchEnd / pageElements.length) * 100);
        this.cdr.detectChanges();

        // Yield cho browser thở
        await new Promise((resolve) => setTimeout(resolve, 5));

        // Force garbage collection hint
        if ((batchStart + BATCH_SIZE) % 50 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      // Save
      const fileName = `phieu-thong-tin-${this.paperSize}-${Date.now()}.pdf`;
      pdf.save(fileName);

      await this.updatePrintStatusAfterPrint(unprintedPallets);

      this.snackBar.open(
        `Xuất ${unprintedPallets.length} phiếu thành công!`,
        "Đóng",
        { duration: 2000 },
      );
    } catch (err) {
      console.error("PDF error:", err);
      this.snackBar.open("Lỗi khi xuất PDF", "Đóng", { duration: 3000 });
    } finally {
      // Restore
      watermarkEls.forEach((el, idx) => {
        el.style.display = watermarkDisplays[idx] ?? "";
      });

      this.displayPages = originalPages;
      this.isLoadingPdf = false;
      this.progressPdf = 0;
      this.cdr.detectChanges();
      printContent?.classList.remove("exporting-pdf");
    }
  }

  /**
   * ===== PRINT USING PDF BLOB =====
   * Reuses PDF generation logic from onExportPdf()
   * Opens PDF in new tab/iframe for printing instead of saving
   */
  async onPrintPDF(): Promise<void> {
    this.isLoadingPdf = true;
    this.progressPdf = 0;

    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));

    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào cần in!", "Đóng", {
        duration: 3000,
      });
      this.isLoadingPdf = false;
      return;
    }

    // Tạo pages
    const tempPages: PrintPage[] = [];
    if (this.paperSize === "A4") {
      for (let i = 0; i < unprintedPallets.length; i += 2) {
        tempPages.push({
          left: unprintedPallets[i],
          right: unprintedPallets[i + 1] || undefined,
        });
      }
    } else {
      for (let i = 0; i < unprintedPallets.length; i++) {
        tempPages.push({
          left: unprintedPallets[i],
          right: undefined,
        });
      }
    }

    const originalPages = this.displayPages;
    this.displayPages = tempPages;
    this.cdr.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 100));
    await this.convertQRCodesToImages();

    const printContent = document.querySelector(".print-content");
    printContent?.classList.add("exporting-pdf");

    // Ẩn watermark
    const watermarkEls = Array.from(
      document.querySelectorAll(".watermark-overlay"),
    ) as HTMLElement[];
    const watermarkDisplays: string[] = [];
    watermarkEls.forEach((el, idx) => {
      watermarkDisplays[idx] = el.style.display;
      el.style.display = "none";
    });

    try {
      const isA5 = this.paperSize === "A5";
      const pdf = new jsPDF(
        isA5 ? "portrait" : "landscape",
        "mm",
        isA5 ? [148, 210] : [297, 210],
      );

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const pageElements = Array.from(
        document.querySelectorAll(".print-page"),
      ) as HTMLElement[];

      console.log(
        `Generating PDF for printing: ${pageElements.length} pages...`,
      );

      // Tối ưu: Giảm scale và tăng batch size
      const BATCH_SIZE = 10;
      const SCALE = 1.2;
      const JPEG_QUALITY = 0.75;

      // Pre-optimize tất cả cards một lần
      const allCards = document.querySelectorAll(
        ".pallet-card",
      ) as NodeListOf<HTMLElement>;
      allCards.forEach((card) => {
        card.style.boxShadow = "none";
        card.style.transform = "none";
        card.style.transition = "none";
      });

      for (
        let batchStart = 0;
        batchStart < pageElements.length;
        batchStart += BATCH_SIZE
      ) {
        const batchEnd = Math.min(batchStart + BATCH_SIZE, pageElements.length);
        const batch = pageElements.slice(batchStart, batchEnd);

        const canvasPromises = batch.map((pageEl) =>
          html2canvas(pageEl, {
            scale: SCALE,
            useCORS: true,
            logging: false,
            backgroundColor: "#ffffff",
            imageTimeout: 5000,
            allowTaint: false,
            removeContainer: true,
            foreignObjectRendering: false,
            windowWidth: pageEl.scrollWidth,
            windowHeight: pageEl.scrollHeight,
          }),
        );

        const canvases = await Promise.all(canvasPromises);

        // Thêm vào PDF
        for (let i = 0; i < canvases.length; i++) {
          const pageIndex = batchStart + i;

          if (pageIndex > 0) {
            pdf.addPage(
              isA5 ? [148, 210] : [297, 210],
              isA5 ? "portrait" : "landscape",
            );
          }

          const canvas = canvases[i];
          const cards = batch[i].querySelectorAll(".pallet-card");
          const imgData = canvas.toDataURL("image/jpeg", JPEG_QUALITY);

          if (cards.length === 1 && this.paperSize === "A4") {
            pdf.addImage(imgData, "JPEG", 0, 0, pageWidth / 2, pageHeight);
          } else {
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const ratio = Math.min(
              pageWidth / imgWidth,
              pageHeight / imgHeight,
            );
            const pdfWidth = imgWidth * ratio;
            const pdfHeight = imgHeight * ratio;
            pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
          }

          // Giải phóng memory
          canvas.width = 0;
          canvas.height = 0;
          canvas.remove();
        }

        this.progressPdf = Math.round((batchEnd / pageElements.length) * 100);
        this.cdr.detectChanges();

        await new Promise((resolve) => setTimeout(resolve, 5));

        if ((batchStart + BATCH_SIZE) % 50 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      // ===== MỞ PDF TRONG IFRAME ĐỂ IN =====
      const pdfBlob = pdf.output("blob");
      const blobUrl = URL.createObjectURL(pdfBlob);

      // Tạo iframe ẩn để in
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.style.position = "fixed";
      iframe.style.left = "0";
      iframe.style.top = "0";
      iframe.style.width = "100%";
      iframe.style.height = "100%";
      iframe.src = blobUrl;
      document.body.appendChild(iframe);

      // Xử lý sau khi iframe load xong
      iframe.onload = () => {
        setTimeout(() => {
          try {
            iframe.contentWindow?.print();
          } catch (err) {
            console.error("Print error:", err);
            // Fallback: mở trong tab mới
            window.open(blobUrl, "_blank");
          }
        }, 500);
      };

      // Cleanup sau khi in xong hoặc người dùng đóng dialog
      this.dialogRef.afterClosed().subscribe(() => {
        URL.revokeObjectURL(blobUrl);
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      });

      // Xác nhận sau khi in xong
      const dialogData: ConfirmDialogData = {
        title: "Bạn đã in chưa?",
        message: "Chọn Xong để cập nhật trạng thái!",
        confirmText: "Xong",
        cancelText: "Hủy",
        type: "info",
      };

      const dialogRef = this.dialog.open(ConfirmDialogComponent, {
        width: "500px",
        data: dialogData,
        disableClose: false,
      });

      dialogRef.afterClosed().subscribe((confirmed: boolean) => {
        if (confirmed) {
          void this.updatePrintStatusAfterPrint(unprintedPallets);
        }
      });

      this.snackBar.open(
        `Đã tạo PDF để in ${unprintedPallets.length} phiếu!`,
        "Đóng",
        { duration: 2000 },
      );
    } catch (err) {
      console.error("PDF print error:", err);
      this.snackBar.open("Lỗi khi in PDF", "Đóng", { duration: 3000 });
    } finally {
      // Restore
      watermarkEls.forEach((el, idx) => {
        el.style.display = watermarkDisplays[idx] ?? "";
      });

      this.displayPages = originalPages;
      this.isLoadingPdf = false;
      this.progressPdf = 0;
      this.cdr.detectChanges();
      printContent?.classList.remove("exporting-pdf");
    }
  }

  /**
   * ===== SERVER-SIDE PDF PRINTING (New Method) =====
   * Gọi API backend để tạo PDF, nhận blob về và in
   * Phân biệt Mobile vs Desktop để tối ưu trải nghiệm
   */
  onPrintFromServer(): void {
    this.isLoadingPdf = true;
    this.progressPdf = 0;
    if (this.printMode === "domestic") {
      void this.onPrintDomestic();
      return;
    }

    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));

    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào cần in!", "Đóng", {
        duration: 3000,
      });
      this.isLoadingPdf = false;
      return;
    }

    // Update progress
    this.progressPdf = 25;
    this.cdr.detectChanges();

    // Gọi API lấy PDF blob
    this.palletService
      .printPallets(unprintedPallets, this.paperSize)
      .subscribe({
        next: (response) => {
          this.progressPdf = 75;
          this.cdr.detectChanges();

          // 1. Lấy dữ liệu Blob từ response body
          const blob = new Blob([response.body!], { type: "application/pdf" });

          // 2. Tạo URL ảo cho file PDF này
          const blobUrl = URL.createObjectURL(blob);

          // 3. Xử lý in (Phân biệt Mobile và PC)
          if (this.isMobileDevice()) {
            this.printForMobile(blobUrl);
          } else {
            this.printForDesktop(blobUrl);
          }

          this.progressPdf = 100;
          this.isLoadingPdf = false;
          this.cdr.detectChanges();

          // Hiện dialog xác nhận sau khi in
          this.showPrintConfirmationDialog(unprintedPallets);
        },
        error: (err) => {
          console.error("Lỗi in từ server:", err);
          this.isLoadingPdf = false;
          this.progressPdf = 0;
          this.cdr.detectChanges();

          // Fallback: dùng phương thức cũ (client-side)
          this.snackBar.open(
            "Lỗi kết nối server, đang dùng phương thức in cũ...",
            "Đóng",
            {
              duration: 3000,
            },
          );
          setTimeout(() => {
            void this.onPrintPDF();
          }, 500);
        },
      });
  }

  /**
   * Tải PDF về máy thay vì in
   */
  async onDownloadPdf(): Promise<void> {
    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));
    if (this.printMode === "domestic") {
      await this.onExportDomesticPdf();
      return;
    }
    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào để tải!", "Đóng", {
        duration: 3000,
      });
      return;
    }

    this.isLoadingPdf = true;
    this.progressPdf = 0;
    this.cdr.detectChanges();

    try {
      const response = await firstValueFrom(
        this.palletService.downloadPalletsPdf(unprintedPallets, this.paperSize),
      );

      // Tạo blob từ response
      const blob = new Blob([response.body!], { type: "application/pdf" });

      // Lấy filename từ header Content-Disposition
      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = `pallet-export-${this.paperSize}-${Date.now()}.pdf`;

      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename=([^;]+)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/"/g, "");
        }
      }

      // Tạo link tải về
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Giải phóng URL
      window.URL.revokeObjectURL(downloadUrl);

      this.snackBar.open(
        `Đã tải ${unprintedPallets.length} phiếu thành công!`,
        "Đóng",
        {
          duration: 2000,
        },
      );
    } catch (error) {
      console.error("Lỗi tải PDF:", error);
      this.snackBar.open("Lỗi khi tải PDF", "Đóng", { duration: 3000 });
    } finally {
      this.isLoadingPdf = false;
      this.progressPdf = 0;
      this.cdr.detectChanges();
    }
  }

  /**
   * Kiểm tra thiết bị di động
   */
  isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  }

  /**
   * ===== IN CHO MOBILE (Tối ưu nhất) =====
   * Mở PDF trong tab mới, người dùng dùng chức năng Share -> Print của điện thoại
   */
  printForMobile(blobUrl: string): void {
    // Mở PDF trong tab mới (An toàn nhất trên iOS/Android)
    window.open(blobUrl, "_blank");
  }

  /**
   * ===== IN CHO DESKTOP =====
   * Dùng iframe để in tự động
   */
  printForDesktop(blobUrl: string): void {
    // Tạo iframe ẩn để in
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.style.position = "fixed";
    iframe.style.left = "0";
    iframe.style.top = "0";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.src = blobUrl;
    document.body.appendChild(iframe);

    // Xử lý sau khi iframe load xong
    iframe.onload = () => {
      setTimeout(() => {
        try {
          iframe.contentWindow?.print();
        } catch (err) {
          console.error("Print error:", err);
          // Fallback: mở trong tab mới
          window.open(blobUrl, "_blank");
        }
      }, 500);
    };

    // Cleanup khi dialog đóng
    this.dialogRef.afterClosed().subscribe(() => {
      URL.revokeObjectURL(blobUrl);
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    });
  }

  onPrintModeChange(): void {
    try {
      localStorage.setItem(this.PRINT_MODE_KEY, this.printMode);
    } catch {
      //code
    }
    this.createPages();
    this.cdr.detectChanges();
  }

  /**
   * In phiếu NỘI ĐỊA — mở print window với nội dung xoay 90°
   * Gọi từ onPrint() khi printMode === 'domestic'
   */
  async onPrintDomestic(): Promise<void> {
    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));
    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào cần in!", "Đóng", {
        duration: 3000,
      });
      return;
    }

    /// Build temp pages
    const isA4Dom = this.domesticPaperSize === "A4";
    const tempPages: PrintPage[] = [];

    // Luôn tạo rows 2 phiếu/hàng cho cả A4 và A5
    for (let i = 0; i < unprintedPallets.length; i += 2) {
      tempPages.push({
        left: unprintedPallets[i],
        right: unprintedPallets[i + 1] || undefined,
      });
    }

    // Với A4: build thêm sheets
    const tempSheets: DomesticA4Sheet[] = [];
    if (isA4Dom) {
      for (let i = 0; i < tempPages.length; i += 2) {
        tempSheets.push({
          row1: tempPages[i],
          row2: tempPages[i + 1] || undefined,
        });
      }
    }

    const originalPages = this.displayPages;
    const originalSheets = this.domesticA4Sheets;

    // Set cả 2 để template render đúng
    this.displayPages = tempPages;
    if (isA4Dom) {
      this.domesticA4Sheets = tempSheets;
    }
    this.cdr.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const printArea = document.querySelector(
      ".domestic-content",
    ) as HTMLElement;
    if (!printArea) {
      this.displayPages = originalPages;
      this.cdr.detectChanges();
      return;
    }

    // Clone with images (same pattern as existing onPrint)
    const originalCanvases = Array.from(printArea.querySelectorAll("canvas"));
    const imageDataList: Array<{
      canvas: HTMLCanvasElement;
      dataUrl: string;
      parent: Node;
    }> = [];
    for (const canvas of originalCanvases) {
      try {
        if (canvas.width === 0 || canvas.height === 0) {
          continue;
        }
        const dataUrl = canvas.toDataURL("image/png");
        if (canvas.parentNode) {
          imageDataList.push({ canvas, dataUrl, parent: canvas.parentNode });
        }
      } catch {
        //code
      }
    }
    const tempImages: HTMLImageElement[] = [];
    imageDataList.forEach(({ canvas, dataUrl, parent }) => {
      const img = document.createElement("img");
      img.src = dataUrl;
      img.width = canvas.width;
      img.height = canvas.height;
      img.style.cssText = canvas.style.cssText;
      img.className = canvas.className;
      parent.replaceChild(img, canvas);
      tempImages.push(img);
    });
    await Promise.all(
      tempImages.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((r) => {
              img.onload = () => r();
              img.onerror = () => r();
            }),
      ),
    );
    const clone = printArea.cloneNode(true) as HTMLElement;
    imageDataList.forEach(({ canvas, parent }, idx) => {
      parent.replaceChild(canvas, tempImages[idx]);
    });

    // Restore cả displayPages và domesticA4Sheets
    this.displayPages = originalPages;
    if (isA4Dom) {
      this.domesticA4Sheets = originalSheets;
    }
    this.cdr.detectChanges();

    // Collect styles
    let styles = "";
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        if (sheet.cssRules) {
          for (const rule of Array.from(sheet.cssRules)) {
            styles += rule.cssText + "\n";
          }
        }
      } catch {
        //code
      }
    }
    const isTwoPrint = this.domesticPaperSize === "A5";
    const pageW = isA4Dom ? 297 : 210;
    const pageH = isA4Dom ? 210 : 105;
    const cardW = isA4Dom ? 143 : 102;
    const cardH = 99;

    const printHTML = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <title>Phiếu Nội Địa</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${pageW}mm;
      height: ${pageH}mm;
      margin: 0 !important; padding: 0 !important;
      background: white !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      font-family: Arial, Helvetica, sans-serif;
    }
    @page { 
      size: ${isA4Dom ? "297mm 210mm" : "210mm 105mm"}; 
      margin: 0; 
    }

    ${
      isA4Dom
        ? `
      /* A4: mỗi domestic-sheet-a4 = 1 tờ, các domestic-page bên trong không break */
      .domestic-sheet-a4 { page-break-after: always; page-break-inside: avoid; }
      .domestic-sheet-a4:last-child { page-break-after: avoid; }
      .domestic-page { page-break-after: avoid !important; }
    `
        : `
      /* A5: mỗi domestic-page = 1 tờ */
      .domestic-page { page-break-after: always; }
      .domestic-page:last-child { page-break-after: avoid; }
    `
    }
 
    .domestic-content { 
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      width: ${pageW}mm !important;
      height: ${pageH}mm !important;
      box-sizing: border-box;
    }
    ${
      isA4Dom
        ? `
      /* A4: nhiều tờ nối tiếp, không ép vào 1 khung 210mm */
      .domestic-content {
        display: block !important;
        height: auto !important;
      }
    `
        : ""
    }
 
    .domestic-page {
      display: flex; flex-direction: row;
      justify-content: center;
      width: ${pageW}mm; height: ${cardH}mm;
      page-break-inside: avoid; overflow: hidden;
    }
    .domestic-page:last-child { page-break-after: avoid; }
 
    .domestic-card {
      width: ${cardW}mm; min-width: ${cardW}mm; max-width: ${cardW}mm;
      height: ${cardH}mm;
      border: 1.5px solid #000; box-shadow: none; box-sizing: border-box;
      padding: 1.5mm 2mm;
      display: flex; flex-direction: column;
      overflow: hidden; position: relative; background: white;
    }
 
    .domestic-inner {
      width: 100%; height: 100%;
      display: flex; flex-direction: column; gap: 0; min-height: 0;
    }
 
    /* Header */
    .dom-header {
      display: flex; align-items: center; gap: 3mm;
      padding-bottom: 2mm;
      flex-shrink: 0; margin-bottom: 1mm;
    }
    .dom-qr-section {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      gap: 1mm !important;
      flex-shrink: 0 !important;
    }
    .dom-qr-frame {
      border: 1.5px solid #000 !important;
      padding: 1mm !important;
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background: white !important;
    }
    .dom-qr-box {
      display: flex; flex-direction: column; align-items: center;
      gap: 0.5mm; flex-shrink: 0;
    }
    .dom-serial {
      font-size: 5pt; font-weight: 500; color: #000;
      text-align: center; word-break: break-all;
      max-width: 26mm; line-height: 1.1;
    }
    .dom-title-block {
      flex: 1; display: flex; align-items: center; justify-content: center;
    }
    .dom-title {
      margin: 0;
      font-size: 28pt !important;
      font-weight: bold !important;
      text-align: center;
      color: #000;
      letter-spacing: 1px !important;
      line-height: 1 !important;
      font-family: Arial, Helvetica, sans-serif !important;
    }
 
    /* Table */
    .dom-table {
      width: 100%; border-collapse: collapse;
      font-size: 8pt; flex: 1; table-layout: fixed;
    }
    .dom-table tbody {
      border: 1px solid black;
    }
    .dom-table tbody tr { border-bottom: 1px solid #000; }
    .dom-table tbody tr:last-child { border-bottom: none; }
    .dom-table td {
      padding: 1.2mm 2mm; vertical-align: middle;
      border-right: 1px solid #000;
      overflow-wrap: break-word; word-break: break-word;
      white-space: normal; line-height: 1.3;
    }
    .dom-table td:last-child { border-right: none; }
 
    /* Label: KHÔNG màu nền */
    .dom-label { width: 22%; font-weight: 400; background: transparent !important; color: #000; font-size: 7pt; white-space: normal; }
    .dom-value { width: 28%; font-weight: 400; color: #000; font-size: 7.5pt; }
    .dom-qty { font-size: 12pt; font-weight: 700; text-align: left; color: #000; white-space: nowrap; }
    .dom-result { font-weight: 400; font-size: 7.5pt; }
    .dom-note { font-size: 7.5pt; font-weight: 400; }
    .dom-note-cell {
      vertical-align: top !important;
      padding: 1.2mm 2mm !important;
      position: relative !important;
      min-height: 14mm !important;
    }
    .dom-note-inner { display: block !important; width: 100% !important; }
    .dom-note-text {
      display: block !important;
      font-size: 7.5pt !important;
      font-weight: 400 !important;
      line-height: 1.3 !important;
      padding-bottom: 38px !important;
    }
    .dom-box-qr-wrapper {
      position: absolute !important;
      bottom: 1mm !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
    }
    .dom-box-qr img, .dom-box-qr canvas {
      display: block !important;
      width: 36px !important;
      height: 36px !important;
    }
 
    /* Footer QR nhỏ góc phải */
    .dom-footer {
      display: flex; justify-content: flex-end; align-items: flex-end;
      flex-shrink: 0; margin-top: auto; padding-top: 1mm;
    }
    /* A4 ngang chia 4 ô bằng nhau (148.5 x ~105mm), phiếu xếp trái→phải, trên→dưới */
    .domestic-sheet-a4 {
      display: flex !important;
      flex-direction: column !important;
      align-items: flex-start !important;
      justify-content: flex-start !important;
      width: ${pageW}mm !important;
      height: 209.5mm !important;
      overflow: hidden !important;
    }
    .domestic-sheet-a4 .domestic-page {
      display: flex !important;
      flex-direction: row !important;
      justify-content: flex-start !important;
      align-items: center !important;
      width: ${pageW}mm !important;
      height: 50% !important;
      overflow: hidden !important;
    }
    .domestic-sheet-a4 .domestic-card {
      margin: 0 ${(pageW / 2 - cardW) / 2}mm !important;
    }
    .watermark-overlay { display: none !important; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  </style>
</head>
<body>
  <div class="domestic-content">${clone.innerHTML}</div>
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 400); };
    window.onafterprint = function() { window.close(); };
  </script>
</body>
</html>`;

    const printWindow = window.open("", "_blank", "width=1200,height=900");
    if (printWindow) {
      printWindow.document.write(printHTML);
      printWindow.document.close();
      printWindow.onunload = () => {
        window.postMessage({ type: "PRINT_DONE" }, window.location.origin);
      };
      const handler = (event: MessageEvent): void => {
        if (event.origin !== window.location.origin) {
          return;
        }
        if (event.data?.type === "PRINT_DONE") {
          const dialogData: ConfirmDialogData = {
            title: "Bạn đã in chưa?",
            message: "Chọn Xong để cập nhật trạng thái!",
            confirmText: "Xong",
            cancelText: "Hủy",
            type: "info",
          };
          const dialogRef = this.dialog.open(ConfirmDialogComponent, {
            width: "500px",
            data: dialogData,
          });
          dialogRef.afterClosed().subscribe((confirmed: boolean) => {
            if (confirmed) {
              void this.updatePrintStatusAfterPrint(unprintedPallets);
            }
          });
          window.removeEventListener("message", handler);
        }
      };
      window.addEventListener("message", handler);
    } else {
      alert("Vui lòng cho phép popup để in!");
    }
  }
  async onExportDomesticPdf(): Promise<void> {
    const unprintedPallets = this.pallets.filter((p) => !this.isNotScanned(p));
    if (unprintedPallets.length === 0) {
      this.snackBar.open("Không có phiếu nào để xuất!", "Đóng", {
        duration: 3000,
      });
      return;
    }

    this.isLoadingPdf = true;
    this.progressPdf = 0;
    this.cdr.detectChanges();

    try {
      const response = await firstValueFrom(
        this.palletService.downloadDomesticPalletsPdf(
          unprintedPallets,
          this.domesticPaperSize,
        ),
      );

      const blob = new Blob([response.body!], { type: "application/pdf" });

      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = `phieu-noi-dia-${this.domesticPaperSize}-${Date.now()}.pdf`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename=([^;]+)/);
        if (match?.[1]) {
          filename = match[1].replace(/"/g, "");
        }
      }

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      await this.updatePrintStatusAfterPrint(unprintedPallets);
      this.snackBar.open(
        `Đã tải ${unprintedPallets.length} phiếu nội địa thành công!`,
        "Đóng",
        { duration: 2000 },
      );
    } catch (error) {
      console.error("Lỗi tải PDF nội địa:", error);
      this.snackBar.open("Lỗi khi tải PDF nội địa", "Đóng", { duration: 3000 });
    } finally {
      this.isLoadingPdf = false;
      this.progressPdf = 0;
      this.cdr.detectChanges();
    }
  }
  /**
   * Hiện dialog xác nhận sau khi in
   */
  private showPrintConfirmationDialog(
    unprintedPallets: PrintPalletData[],
  ): void {
    const dialogData: ConfirmDialogData = {
      title: "Bạn đã in chưa?",
      message: "Chọn Xong để cập nhật trạng thái!",
      confirmText: "Xong",
      cancelText: "Hủy",
      type: "info",
    };

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "500px",
      data: dialogData,
      disableClose: false,
    });

    dialogRef.afterClosed().subscribe((confirmed: boolean) => {
      if (confirmed) {
        void this.updatePrintStatusAfterPrint(unprintedPallets);
      }
    });
  }

  // ========== TỐI ƯU QR CODE: Chuyển đổi nhanh hơn ==========
  private async convertQRCodesToImages(): Promise<void> {
    const qrElements = Array.from(document.querySelectorAll("qrcode"));

    // Batch convert QR codes
    const BATCH_SIZE = 20;
    for (let i = 0; i < qrElements.length; i += BATCH_SIZE) {
      const batch = qrElements.slice(i, i + BATCH_SIZE);

      batch.forEach((qr) => {
        const canvas = qr.querySelector("canvas");
        if (canvas) {
          const img = document.createElement("img");
          img.src = canvas.toDataURL("image/png");
          img.style.width = canvas.style.width;
          img.style.height = canvas.style.height;
          img.style.display = "block";
          canvas.replaceWith(img);
        }
      });

      // Yield mỗi batch
      if (i + BATCH_SIZE < qrElements.length) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  }
  // private async convertQRCodesToImages(): Promise<void> {
  //   const qrCanvases = Array.from(
  //     document.querySelectorAll(".print-content canvas"),
  //   ) as HTMLCanvasElement[];

  //   for (const canvas of qrCanvases) {
  //     try {
  //       if (canvas.width === 0 || canvas.height === 0) {
  //         continue;
  //       }

  //       const dataUrl = canvas.toDataURL("image/png");
  //       const img = document.createElement("img");
  //       img.src = dataUrl;
  //       img.width = canvas.width;
  //       img.height = canvas.height;
  //       img.style.cssText = canvas.style.cssText;
  //       img.className = canvas.className;

  //       if (canvas.parentNode) {
  //         canvas.parentNode.replaceChild(img, canvas);
  //       }
  //     } catch (err) {
  //       console.error("QR conversion failed:", err);
  //     }
  //   }

  //   // Đợi images load
  //   const images = Array.from(document.querySelectorAll(".print-content img"));
  //   await Promise.all(
  //     images.map((img: any) => {
  //       if (img.complete) {
  //         return Promise.resolve();
  //       }
  //       return new Promise((resolve) => {
  //         img.onload = resolve;
  //         img.onerror = resolve;
  //       });
  //     }),
  //   );
  // }
  private loadPrintModePreference(): void {
    const saved = localStorage.getItem(this.PRINT_MODE_KEY);
    if (saved === "export" || saved === "domestic") {
      this.printMode = saved;
    }
    const savedDom = localStorage.getItem(this.DOMESTIC_PAPER_KEY);
    if (savedDom === "A4" || savedDom === "A5") {
      this.domesticPaperSize = savedDom;
    }
  }
  private loadPaperSizePreference(): void {
    const savedSize = localStorage.getItem(this.PAPER_SIZE_STORAGE_KEY);
    if (savedSize === "A4" || savedSize === "A5") {
      this.paperSize = savedSize;
      console.log(`Loaded saved paper size: ${savedSize}`);
    } else {
      // Mặc định là A4 nếu chưa có trong localStorage
      this.paperSize = "A4";
    }
  }

  private async updatePrintStatusAfterPrint(
    pallets: PrintPalletData[],
  ): Promise<void> {
    try {
      const currentUser = this.accountService.isAuthenticated()
        ? this.accountService["userIdentity"]?.login
        : "unknown";
      const payload = pallets
        .filter((p) => p.id != null)
        .map((p) => ({
          id: p.id!,
          print_status: true,
          updated_by: currentUser ?? "unknown",
        }));
      const missingId = pallets.filter((p) => p.id == null);
      if (missingId.length > 0) {
        console.error("Pallet thiếu ID:", missingId);
        throw new Error(
          "Không thể cập nhật trạng thái in vì có pallet thiếu ID",
        );
      }

      await firstValueFrom(
        this.planningService.updatePalletPrintStatus(payload),
      );

      // Cập nhật printStatus trong local data
      pallets.forEach((p) => {
        p.printStatus = true;
      });
      this.hasPrinted = true;

      console.log(`Updated print status for ${pallets.length} pallets`);
      this.snackBar.open(
        `Đã cập nhật trạng thái in cho ${pallets.length} phiếu`,
        "Đóng",
        {
          duration: 2000,
        },
      );
    } catch (error) {
      console.error("Error updating print status:", error);
      this.snackBar.open("Lỗi khi cập nhật trạng thái in", "Đóng", {
        duration: 3000,
      });
    }
  }
}

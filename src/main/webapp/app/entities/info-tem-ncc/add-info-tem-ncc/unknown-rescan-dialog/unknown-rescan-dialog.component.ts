import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnInit,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { take } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import { buildVendorQrCode } from "app/entities/generate-tem-in/receiving-supplies/vendor-reel-log-import.util";
import {
  CreateVendorLabelInfoPayload,
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../../services/info-tem-ncc.service";
import { VendorQrMappingConfig } from "../../shared/vendor-qr-mapping.util";
import { openVendorNccLabelPrint } from "../../shared/split-label-print.util";
import { playScanSound } from "../../shared/scan-sound.util";
import { isPanaSent } from "../../shared/unknown-panacim";
import { UnknownRegisterService } from "../../shared/unknown-register.service";
import {
  buildUnknownReelIds,
  canTakeRescanBox,
  checkRescanBox,
  readUnknownMeta,
  RescanBox,
  writeUnknownMeta,
} from "../../shared/unknown-material.util";

export interface UnknownRescanDialogData {
  /** Tem đại diện được chọn */
  rep: VendorLabelInfoDto;
  /**
   * Các tem đại diện Chờ quét khác của đơn — thùng quét ra vật tư khác mà cùng pallet với tem
   * đang chọn thì tự chuyển sang tem đại diện cùng part trên pallet đó.
   */
  otherReps: VendorLabelInfoDto[];
  materialNameBySap: Record<string, string>;
  deliveryNotice: string;
  vendorCode: string;
  vendorName: string;
  invoiceNumber: string;
  contractCode: string;
  takenReelIds: string[];
  mappingConfig: VendorQrMappingConfig | null;
  isMobile: boolean;
}

export interface UnknownRescanDialogResult {
  changed: boolean;
}

interface ScanLog {
  code: string;
  ok: boolean;
  message: string;
  quantity?: number;
  lot?: string;
  seq?: number;
}

@Component({
  selector: "jhi-unknown-rescan-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: "./unknown-rescan-dialog.component.html",
  styleUrls: ["./unknown-rescan-dialog.component.scss"],
})
export class UnknownRescanDialogComponent implements OnInit, AfterViewInit {
  @ViewChild("scanInput") scanInput?: ElementRef<HTMLInputElement>;

  rep: VendorLabelInfoDto;
  scanCode = "";
  logs: ScanLog[] = [];
  isBusy = false;

  /** Thùng tem hỏng: sinh mã mới cho 1 thùng */
  showNewCode = false;
  newQty: number | null = null;
  newLot = "";

  /** Đưa tem đại diện về 0 (đếm thừa lúc dỡ) */
  showZero = false;
  zeroReason = "";

  private changed = false;
  private queue: string[] = [];
  private taken: Set<string>;
  private currentUser = "";
  private partsBySap = new Map<string, string[]>();

  constructor(
    private dialogRef: MatDialogRef<
      UnknownRescanDialogComponent,
      UnknownRescanDialogResult
    >,
    @Inject(MAT_DIALOG_DATA) public data: UnknownRescanDialogData,
    private dialog: MatDialog,
    private infoTemNccService: InfoTemNccService,
    private registerService: UnknownRegisterService,
    private notificationService: NotificationService,
    private accountService: AccountService,
  ) {
    this.rep = { ...data.rep };
    this.taken = new Set(data.takenReelIds);
  }

  ngOnInit(): void {
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.currentUser = account?.login ?? "";
      });
    for (const r of [this.rep, ...this.data.otherReps]) {
      const sap = toText(r.sapCode);
      if (sap && !this.partsBySap.has(sap)) {
        this.partsBySap.set(sap, []);
        this.infoTemNccService
          .getPartNumbersBySapCode(sap)
          .subscribe((parts) => this.partsBySap.set(sap, parts));
      }
    }
  }

  ngAfterViewInit(): void {
    this.focusScan();
  }

  get meta(): { boxes: number; scanned: number } {
    const m = readUnknownMeta(this.rep);
    return { boxes: m?.boxes ?? 0, scanned: m?.scanned ?? 0 };
  }

  get remaining(): number {
    return Number(this.rep.initialQuantity ?? 0);
  }

  get materialName(): string {
    return this.data.materialNameBySap[toText(this.rep.sapCode)] ?? "";
  }

  get palletOtherCount(): number {
    return this.sameRepsOnPallet().length;
  }

  onScanEnter(): void {
    const code = this.scanCode.trim();
    this.scanCode = "";
    if (!code) {
      return;
    }
    this.queue.push(code);
    this.processQueue();
  }

  onToggleNewCode(): void {
    this.showNewCode = !this.showNewCode;
    this.showZero = false;
    if (this.showNewCode) {
      const m = this.meta;
      this.newQty = m.boxes > 0 ? Math.floor(this.remaining / m.boxes) : null;
      this.newLot = toText(this.rep.lot);
    }
  }

  /** Thùng tem hỏng: sinh mã mới + in tem, vẫn trừ tem đại diện */
  onCreateNewCode(): void {
    const qty = Math.floor(Number(this.newQty) || 0);
    if (this.isBusy || qty <= 0) {
      return;
    }
    if (qty > this.remaining) {
      this.notificationService.warning(
        `SL ${qty} lớn hơn phần còn lại của tem đại diện (${this.remaining}).`,
      );
      return;
    }
    if (this.meta.boxes <= 0) {
      this.notificationService.warning(
        "Tem đại diện đã quét đủ số thùng khai báo — không tạo thêm thùng.",
      );
      return;
    }
    const sap = toText(this.rep.sapCode);
    const [reelId] = buildUnknownReelIds(sap, 1, new Date(), this.taken);
    const partNumber = toText(this.rep.partNumber);
    const lot = this.newLot.trim() || toText(this.rep.lot);
    const qr = buildVendorQrCode({
      reelId,
      partNumber,
      vendorCode: this.data.vendorCode,
      poOrContract: toText(this.rep.userData5),
      mfgDate: toText(this.rep.manufacturingDate),
      quantity: qty,
      lotNumber: lot,
    });
    this.applyBox(
      this.rep,
      { reelId, partNumber, sapCode: sap, quantity: qty },
      { lot, vendorQrCode: qr },
      true,
    );
  }

  onToggleZero(): void {
    this.showZero = !this.showZero;
    this.showNewCode = false;
  }

  /** Đếm thừa lúc dỡ: đưa tem đại diện về 0, ghi lý do */
  onZero(): void {
    const reason = this.zeroReason.trim();
    if (this.isBusy || !reason) {
      return;
    }
    const meta = readUnknownMeta(this.rep);
    if (!meta) {
      return;
    }
    const before = this.remaining;
    const updated: VendorLabelInfoDto = {
      ...this.rep,
      initialQuantity: 0,
      updatedBy: this.currentUser || null,
      vendorAdditionalData: writeUnknownMeta({
        ...meta,
        boxes: 0,
        note: `${meta.note} · Đưa về 0 (${before}): ${reason}`.slice(0, 255),
      }),
    };
    this.isBusy = true;
    this.infoTemNccService.updateVendorLabelInfo(updated).subscribe({
      next: (saved) => {
        this.isBusy = false;
        this.rep = { ...updated, ...(saved ?? {}) };
        this.changed = true;
        this.showZero = false;
        this.zeroReason = "";
        this.notificationService.success(
          "Đã đưa tem đại diện về 0 — bóc tem đại diện khỏi pallet.",
        );
        if (isPanaSent(this.rep)) {
          this.notificationService.warning(
            `Tem đại diện đã nhập kho PanaCIM — điều chỉnh tồn ${before} của "${toText(this.rep.reelId)}" trên PanaCIM.`,
          );
        }
      },
      error: (err: unknown) => {
        this.isBusy = false;
        this.notificationService.error(
          resolveHttpErrorMessage(err, "Đưa tem đại diện về 0 thất bại."),
        );
      },
    });
  }

  onPrintRep(): void {
    openVendorNccLabelPrint(this.dialog, [this.rep], this.printContext());
  }

  onClose(): void {
    if (this.isBusy) {
      return;
    }
    this.dialogRef.close({ changed: this.changed });
  }

  // ==================== Private ====================

  /** Xử lý lần lượt từng mã (quét liên tục không bị chồng request) */
  private processQueue(): void {
    if (this.isBusy) {
      return;
    }
    const code = this.queue.shift();
    if (!code) {
      return;
    }
    const config = this.data.mappingConfig;
    if (!config?.fieldMappings?.length) {
      this.reject(code, "Chưa có kịch bản scan — không tách được mã QR.");
      return;
    }
    const { box } = this.registerService.parseBox(code, config, this.rep);
    const target = this.pickTarget(box);
    const error = checkRescanBox(
      {
        sapCode: toText(target.sapCode),
        partNumbers: this.partsOf(target),
        remaining: Number(target.initialQuantity ?? 0),
        boxesLeft: readUnknownMeta(target)?.boxes ?? 0,
      },
      box,
      this.taken,
    );
    if (error) {
      this.reject(box.reelId || code, error);
      return;
    }
    this.applyBox(
      target,
      box,
      this.registerService.parseBox(code, config, target).fields,
      false,
    );
  }

  /**
   * Tem đại diện nhận thùng: tem đang chọn nếu cùng vật tư; không thì tem đại diện cùng
   * part trên cùng pallet (đúng 1 tem) → chuyển sang tem đó.
   */
  private pickTarget(box: RescanBox): VendorLabelInfoDto {
    const matches = (r: VendorLabelInfoDto): boolean =>
      !checkRescanBox(
        {
          sapCode: toText(r.sapCode),
          partNumbers: this.partsOf(r),
          remaining: Number.POSITIVE_INFINITY,
        },
        { ...box, quantity: Math.max(1, box.quantity) },
        new Set(),
      );
    if (matches(this.rep)) {
      return this.rep;
    }
    const same = this.sameRepsOnPallet().filter(matches);
    if (same.length === 1) {
      this.data.otherReps = [
        this.rep,
        ...this.data.otherReps.filter((r) => r !== same[0]),
      ];
      this.rep = { ...same[0] };
      this.notificationService.info(
        `Chuyển sang tem đại diện ${toText(this.rep.sapCode)} cùng pallet.`,
      );
    }
    return this.rep;
  }

  /** Đăng ký thùng thật vào tem đại diện (tạo thùng → trừ tem đại diện → tách PanaCIM nếu đã nhập kho) */
  private applyBox(
    rep: VendorLabelInfoDto,
    box: RescanBox,
    fields: Partial<CreateVendorLabelInfoPayload>,
    printAfter: boolean,
  ): void {
    this.isBusy = true;
    this.taken.add(box.reelId);
    this.registerService
      .registerBox({
        rep,
        box,
        fields,
        user: this.currentUser,
        materialName: this.data.materialNameBySap[toText(rep.sapCode)] ?? "",
        comment: `Quét bù tem đại diện ${toText(rep.reelId)}`,
      })
      .subscribe({
        next: ({ child, rep: savedRep, warning }) => {
          this.isBusy = false;
          this.changed = true;
          this.rep = savedRep;
          if (warning) {
            this.notificationService.warning(warning);
          }
          const m = this.meta;
          this.logs = [
            {
              code: box.reelId,
              ok: true,
              message: printAfter ? "Mã mới · đã trừ tem đại diện" : "Đã nhận",
              quantity: box.quantity,
              lot: toText(child.lot),
              seq: m.scanned,
            },
            ...this.logs,
          ];
          playScanSound(true);
          if (printAfter && !this.data.isMobile) {
            openVendorNccLabelPrint(this.dialog, [child], this.printContext());
          }
          if (printAfter) {
            this.showNewCode = false;
          }
          if (this.remaining <= 0) {
            this.notificationService.success(
              "Tem đại diện đã về 0 — bóc tem đại diện khỏi pallet.",
            );
          } else if (m.boxes <= 0) {
            this.notificationService.warning(
              `Đã quét đủ ${m.scanned} thùng khai báo, tem đại diện còn ${this.remaining.toLocaleString("vi-VN")} — kiểm tra lại, đếm thừa thì bấm "Đưa về 0".`,
            );
          }
          this.focusScan();
          this.processQueue();
        },
        error: (err: unknown) => {
          this.isBusy = false;
          this.taken.delete(box.reelId);
          this.reject(
            box.reelId,
            err instanceof Error ? err.message : "Lưu thùng quét bù thất bại.",
          );
        },
      });
  }

  private reject(code: string, message: string): void {
    this.logs = [{ code, ok: false, message }, ...this.logs];
    playScanSound(false);
    this.focusScan();
    this.processQueue();
  }

  private sameRepsOnPallet(): VendorLabelInfoDto[] {
    const pallet = toText(this.rep.serialPallet);
    return pallet
      ? this.data.otherReps.filter(
          (r) => toText(r.serialPallet) === pallet && canTakeRescanBox(r),
        )
      : [];
  }

  private partsOf(r: VendorLabelInfoDto): string[] {
    return [
      toText(r.partNumber),
      ...(this.partsBySap.get(toText(r.sapCode)) ?? []),
    ].filter(Boolean);
  }

  private printContext(): Parameters<typeof openVendorNccLabelPrint>[2] {
    return {
      sapCode: toText(this.rep.sapCode),
      materialName: this.materialName,
      vendorName: this.data.vendorName,
      invoiceNumber: this.data.invoiceNumber,
      contractCode: this.data.contractCode,
      operator: this.currentUser,
    };
  }

  private focusScan(): void {
    setTimeout(() => this.scanInput?.nativeElement.focus());
  }
}

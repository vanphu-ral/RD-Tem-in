import { Component, Inject, OnInit } from "@angular/core";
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
import { forkJoin, from, Observable, of, throwError } from "rxjs";
import {
  catchError,
  map,
  mergeMap,
  switchMap,
  take,
  toArray,
} from "rxjs/operators";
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
import { WarehouseExportService } from "app/entities/warehouse-export/warehouse-export.service";
import {
  buildSplitInventoryPayload,
  SPLIT_BUSINESS_TYPE,
  SplitInventoryService,
} from "../../shared/split-inventory.service";
import { openVendorNccLabelPrint } from "../../shared/split-label-print.util";
import {
  isPanaSent,
  splitChildrenOnPanacim,
} from "../../shared/unknown-panacim";
import {
  buildUnknownReelIds,
  readUnknownMeta,
  splitEvenly,
  writeUnknownMeta,
} from "../../shared/unknown-material.util";

export interface UnknownSplitDialogData {
  /** Tem đại diện (không có tem) cần tách */
  rep: VendorLabelInfoDto;
  materialName: string;
  deliveryNotice: string;
  vendorCode: string;
  vendorName: string;
  invoiceNumber: string;
  contractCode: string;
  takenReelIds: string[];
  isMobile: boolean;
}

export interface UnknownSplitDialogResult {
  changed: boolean;
}

/**
 * Tách tem đại diện (không có tem) thành N tem thùng: tem gốc giữ mã làm tem #1 (chỉ giảm SL),
 * N-1 tem còn lại sinh mã mới. Mobile chỉ tạo mã, in sau trên desktop.
 */
@Component({
  selector: "jhi-unknown-split-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: "./unknown-split-dialog.component.html",
  styleUrls: ["./unknown-split-dialog.component.scss"],
})
export class UnknownSplitDialogComponent implements OnInit {
  count: number | null = null;
  qtys: number[] = [];
  editQty = false;
  isBusy = false;

  private currentUser = "";

  constructor(
    private dialogRef: MatDialogRef<
      UnknownSplitDialogComponent,
      UnknownSplitDialogResult
    >,
    @Inject(MAT_DIALOG_DATA) public data: UnknownSplitDialogData,
    private dialog: MatDialog,
    private infoTemNccService: InfoTemNccService,
    private exportService: WarehouseExportService,
    private splitInventoryService: SplitInventoryService,
    private notificationService: NotificationService,
    private accountService: AccountService,
  ) {}

  ngOnInit(): void {
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.currentUser = account?.login ?? "";
      });
    // Mặc định tách theo số thùng đã khai báo
    const boxes = readUnknownMeta(this.data.rep)?.boxes ?? 0;
    this.count = boxes > 1 ? boxes : 2;
    this.onCountChange();
  }

  get total(): number {
    return Number(this.data.rep.initialQuantity ?? 0);
  }

  get note(): string {
    return readUnknownMeta(this.data.rep)?.note ?? "";
  }

  get sum(): number {
    return this.qtys.reduce((s, q) => s + (Math.floor(Number(q)) || 0), 0);
  }

  get perTem(): number {
    return this.qtys[0] ?? 0;
  }

  get evenly(): boolean {
    return this.qtys.every((q) => q === this.qtys[0]);
  }

  get error(): string {
    const n = Math.floor(Number(this.count) || 0);
    if (n < 2) {
      return "Tách ít nhất thành 2 tem.";
    }
    if (n > this.total) {
      return "Số tem lớn hơn SL.";
    }
    if (this.qtys.some((q) => !(Math.floor(Number(q)) > 0))) {
      return "SL mỗi tem phải lớn hơn 0.";
    }
    if (this.sum !== this.total) {
      return `Tổng SL các tem (${this.sum.toLocaleString("vi-VN")}) phải bằng SL tem gốc (${this.total.toLocaleString("vi-VN")}).`;
    }
    return "";
  }

  onCountChange(): void {
    const n = Math.floor(Number(this.count) || 0);
    this.qtys = n >= 1 && n <= this.total ? splitEvenly(this.total, n) : [];
  }

  trackIndex(i: number): number {
    return i;
  }

  onSplit(): void {
    if (this.isBusy || this.error) {
      return;
    }
    const rep = this.data.rep;
    const meta = readUnknownMeta(rep);
    if (!meta) {
      return;
    }
    const qtys = this.qtys.map((q) => Math.floor(Number(q)));
    const newIds = buildUnknownReelIds(
      toText(rep.sapCode),
      qtys.length - 1,
      new Date(),
      new Set(this.data.takenReelIds),
    );
    const printed = !this.data.isMobile;
    const childMeta = writeUnknownMeta({
      kind: "BOX",
      source: "NO_LABEL",
      boxes: 1,
      printed,
      note: meta.note,
    });
    const payloads = newIds.map((reelId, i) =>
      this.childPayload(rep, reelId, qtys[i + 1], childMeta),
    );
    const updatedRep: VendorLabelInfoDto = {
      ...rep,
      initialQuantity: qtys[0],
      vendorQrCode: this.qrFor(rep, toText(rep.reelId), qtys[0]),
      updatedBy: this.currentUser || null,
      vendorAdditionalData: childMeta,
    };
    const palletCode = toText(rep.serialPallet);
    this.isBusy = true;

    this.createChildren(payloads, palletCode)
      .pipe(
        switchMap((children) =>
          this.infoTemNccService.updateVendorLabelInfo(updatedRep).pipe(
            map((saved) => ({
              children,
              rep: { ...updatedRep, ...(saved ?? {}) },
            })),
            // Giảm SL tem gốc lỗi → xóa các tem vừa tạo để SL không bị tính 2 lần
            catchError((err: unknown) => {
              const undo$: Observable<unknown> = children.length
                ? forkJoin(
                    children
                      .filter((c) => c.id)
                      .map((c) =>
                        this.infoTemNccService
                          .deleteVendorLabelInfo(c.id)
                          .pipe(catchError(() => of(null))),
                      ),
                  )
                : of(null);
              return undo$.pipe(switchMap(() => throwError(() => err)));
            }),
          ),
        ),
        // Tem gốc đã nhập kho → tách trên PanaCIM; chưa nhập kho thì gửi sau ở luồng thường
        switchMap((res) =>
          isPanaSent(rep)
            ? this.splitOnPana(rep, res.children, res.rep)
            : of(res),
        ),
      )
      .subscribe({
        next: ({ children, rep: savedRep }) => {
          this.isBusy = false;
          this.saveHistory(children, savedRep);
          const all = [savedRep, ...children];
          if (printed) {
            openVendorNccLabelPrint(this.dialog, all, {
              sapCode: toText(rep.sapCode),
              materialName: this.data.materialName,
              vendorName: this.data.vendorName,
              invoiceNumber: this.data.invoiceNumber,
              contractCode: this.data.contractCode,
              operator: this.currentUser,
            });
          }
          this.notificationService.success(
            `Đã tách thành ${all.length} tem (${children.length} mã mới).`,
          );
          this.dialogRef.close({ changed: true });
        },
        error: (err: unknown) => {
          this.isBusy = false;
          this.notificationService.error(
            err instanceof Error
              ? err.message
              : resolveHttpErrorMessage(err, "Tách tem thất bại."),
          );
        },
      });
  }

  onClose(): void {
    if (!this.isBusy) {
      this.dialogRef.close({ changed: false });
    }
  }

  // ==================== Private ====================

  /**
   * Tách từng tem mới khỏi tem gốc trên PanaCIM. Tem tách lỗi → xóa khỏi DB, cộng SL lại
   * tem gốc (lỗi hết → trả tem gốc như cũ và báo lỗi).
   */
  private splitOnPana(
    original: VendorLabelInfoDto,
    children: VendorLabelInfoDto[],
    savedRep: VendorLabelInfoDto,
  ): Observable<{ children: VendorLabelInfoDto[]; rep: VendorLabelInfoDto }> {
    return splitChildrenOnPanacim(
      this.exportService,
      this.infoTemNccService,
      original,
      children,
      `Tách tem ${toText(original.reelId)}`,
    ).pipe(
      switchMap((res) => {
        res.warnings.forEach((w) => this.notificationService.warning(w));
        if (!res.failed.length) {
          return of({ children: res.done, rep: savedRep });
        }
        const back = res.failed.reduce(
          (s, f) => s + Number(f.rec.initialQuantity ?? 0),
          0,
        );
        const restored: VendorLabelInfoDto = res.done.length
          ? {
              ...savedRep,
              initialQuantity: Number(savedRep.initialQuantity ?? 0) + back,
              vendorQrCode: this.qrFor(
                savedRep,
                toText(savedRep.reelId),
                Number(savedRep.initialQuantity ?? 0) + back,
              ),
            }
          : { ...original, updatedBy: this.currentUser || null };
        const deletes = res.failed
          .filter((f) => f.rec.id)
          .map((f) =>
            this.infoTemNccService
              .deleteVendorLabelInfo(f.rec.id)
              .pipe(catchError(() => of(null))),
          );
        const message = `${res.failed.length} tem tách trên PanaCIM lỗi, đã hoàn lại: ${res.failed[0].error}`;
        const undo$: Observable<unknown> = deletes.length
          ? forkJoin(deletes)
          : of(null);
        return undo$.pipe(
          switchMap(() =>
            this.infoTemNccService.updateVendorLabelInfo(restored),
          ),
          catchError(() => of(null)),
          switchMap(() => {
            if (!res.done.length) {
              return throwError(() => new Error(message));
            }
            this.notificationService.error(message);
            return of({ children: res.done, rep: restored });
          }),
        );
      }),
    );
  }

  private childPayload(
    rep: VendorLabelInfoDto,
    reelId: string,
    quantity: number,
    meta: string,
  ): CreateVendorLabelInfoPayload {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const {
      id,
      deliveryNotification,
      sapPor1,
      serialPallet,
      palletBoxMappingId,
      palletBoxMapping,
      ...rest
    } = rep;
    return {
      ...rest,
      reelId,
      initialQuantity: quantity,
      vendorQrCode: this.qrFor(rep, reelId, quantity),
      vendorAdditionalData: meta,
      createdBy: this.currentUser || null,
      createdAt: null,
      updatedBy: null,
      updatedAt: null,
      panaSendStatus: null,
      sapSendStatus: rep.sapSendStatus ?? null,
      deliveryNotificationId:
        rep.deliveryNotificationId ?? rep.deliveryNotification?.id ?? null,
      sapPor1Id: rep.sapPor1Id ?? rep.sapPor1?.id ?? null,
    };
  }

  private qrFor(rep: VendorLabelInfoDto, reelId: string, qty: number): string {
    return buildVendorQrCode({
      reelId,
      partNumber: toText(rep.partNumber),
      vendorCode: toText(rep.vendor) || this.data.vendorCode,
      poOrContract: toText(rep.userData5),
      mfgDate: toText(rep.manufacturingDate),
      quantity: qty,
      lotNumber: toText(rep.lot),
    });
  }

  /** Có pallet → 1 lần POST /pallet; không → POST từng tem (tối đa 4 song song) */
  private createChildren(
    payloads: CreateVendorLabelInfoPayload[],
    palletCode: string,
  ): Observable<VendorLabelInfoDto[]> {
    const merge = (
      p: CreateVendorLabelInfoPayload,
      saved: VendorLabelInfoDto | undefined,
    ): VendorLabelInfoDto => ({
      ...p,
      ...(saved ?? {}),
      id: saved?.id ?? 0,
      serialPallet: palletCode || null,
      deliveryNotificationId: p.deliveryNotificationId,
      sapPor1Id: p.sapPor1Id,
    });
    if (palletCode) {
      return this.infoTemNccService
        .createPalletVendorLabelInfos({
          serialPallet: palletCode,
          vendorLabelInfoList: payloads,
        })
        .pipe(
          map((list) =>
            payloads.map((p) =>
              merge(
                p,
                list.find((r) => toText(r.reelId) === p.reelId),
              ),
            ),
          ),
        );
    }
    return from(payloads).pipe(
      mergeMap(
        (p) =>
          this.infoTemNccService
            .createVendorLabelInfo(p)
            .pipe(map((saved) => merge(p, saved ?? undefined))),
        4,
      ),
      toArray(),
    );
  }

  /** Lịch sử tách: mỗi mã mới có cha = tem gốc (lỗi bỏ qua) */
  private saveHistory(
    children: VendorLabelInfoDto[],
    rep: VendorLabelInfoDto,
  ): void {
    for (const child of children) {
      this.splitInventoryService
        .save(
          buildSplitInventoryPayload({
            sources: [
              child as unknown as Record<string, unknown>,
              rep as unknown as Record<string, unknown>,
            ],
            businessSourceId: child.deliveryNotificationId ?? null,
            businessType: SPLIT_BUSINESS_TYPE.vendorLabel,
            reelId: toText(child.reelId),
            parentReelId: toText(rep.reelId),
            quantity: Number(child.initialQuantity ?? 0),
            user: this.currentUser || "unknown",
            overrides: {
              spMaterialName: this.data.materialName || null,
              comments: "Tách tem đại diện (không có tem)",
            },
          }),
        )
        .subscribe({ error: () => undefined });
    }
  }
}

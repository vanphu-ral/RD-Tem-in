import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { HttpErrorResponse } from "@angular/common/http";
import { forkJoin, Observable, of } from "rxjs";
import { catchError, finalize, map, switchMap, take } from "rxjs/operators";
import {
  ListMaterialService,
  RawGraphQLMaterial,
} from "app/entities/list-material/services/list-material.service";
import { MaterialUpdateService } from "app/entities/list-material/services/material-update.service";
import { WarehouseCacheService } from "app/entities/list-material/services/warehouse-cache.service";
import { extractReelIdBeforeHash } from "app/entities/list-material/services/scan-code.util";
import {
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "app/entities/info-tem-ncc/services/info-tem-ncc.service";
import { isSendFlagOn } from "app/entities/info-tem-ncc/services/vendor-label-send.service";
import {
  boxLocation,
  locationFields,
} from "app/entities/info-tem-ncc/shared/box-location.util";
import {
  fromDateInputValue,
  toDateInputValue,
} from "app/entities/info-tem-ncc/shared/scan-item-columns.util";
import { isOrderCompleted } from "app/entities/info-tem-ncc/shared/order-completion.util";
import { AccountService } from "app/core/auth/account.service";
import { TimestampToDatePipe } from "app/shared/pipes/timestamp-to-date";

export type QuickScanMode = "box" | "pallet";

/** Đóng dialog với id đơn (TBGH) → trang chủ mở màn scan của đơn đó */
export interface QuickScanResult {
  deliveryId: number;
}

/** Kết quả scan thùng: cuộn trong PanaCIM và / hoặc tem NCC (vendor-label-info) */
interface BoxResult {
  material: RawGraphQLMaterial | null;
  label: VendorLabelInfoDto | null;
}

/** Ô sửa (chuỗi; ngày dạng yyyy-MM-dd cho input date) */
interface EditForm {
  partNumber: string;
  lot: string;
  vendor: string;
  quantity: string;
  rankAp: string;
  rankMau: string;
  rankQuang: string;
  userData4: string;
  po: string;
  msl: string;
  location: string;
  mfg: string;
  exp: string;
}

interface InfoField {
  label: string;
  value: string;
  wide?: boolean;
}

/**
 * Scan nhanh ở trang chủ:
 *  - Thùng: tra PanaCIM + tem NCC → hiện đầy đủ thông tin, cho cập nhật:
 *    · đã gửi PanaCIM: SL / vị trí / HSD qua luồng cập nhật của Danh sách vật tư,
 *      Lot / Mã PO sửa trực tiếp trace PanaCIM (đồng bộ tem NCC);
 *    · chưa gửi: sửa tem NCC (PUT /vendor-label-infos/{id}).
 *  - Pallet: tra pallet theo mã → đơn TBGH của các thùng trên pallet → mở đơn đó.
 */
@Component({
  selector: "jhi-quick-scan-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatIconModule,
    MatAutocompleteModule,
    TimestampToDatePipe,
  ],
  templateUrl: "./quick-scan-dialog.component.html",
  styleUrls: ["./quick-scan-dialog.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickScanDialogComponent implements AfterViewInit {
  @ViewChild("scanInput") scanInput?: ElementRef<HTMLInputElement>;

  mode: QuickScanMode = "box";
  code = "";
  busy = false;
  error = "";
  notice = "";
  material: RawGraphQLMaterial | null = null;
  label: VendorLabelInfoDto | null = null;
  itemName = "";
  orderCompleted = false;

  editing = false;
  saving = false;
  form: EditForm = emptyForm();
  locationOptions: string[] = [];

  private readonly timestampToDate = new TimestampToDatePipe();
  private locationSeq = 0;

  constructor(
    private dialogRef: MatDialogRef<QuickScanDialogComponent, QuickScanResult>,
    private materialService: ListMaterialService,
    private materialUpdateService: MaterialUpdateService,
    private warehouseCache: WarehouseCacheService,
    private infoTemNccService: InfoTemNccService,
    private accountService: AccountService,
    private cdr: ChangeDetectorRef,
  ) {}

  /** Có kết quả thùng để hiện */
  get hasResult(): boolean {
    return !!(this.material ?? this.label);
  }

  /** Đã gửi PanaCIM: có cuộn trong PanaCIM hoặc tem đã đánh dấu gửi */
  get isPanaSent(): boolean {
    return !!this.material || isSendFlagOn(this.label?.panaSendStatus);
  }

  /** Đã gửi: cần cuộn còn trong PanaCIM; chưa gửi: cần tem NCC, đơn chưa hoàn thành */
  get canEdit(): boolean {
    if (this.isPanaSent) {
      return !!this.material;
    }
    return !!this.label && !this.orderCompleted;
  }

  get readOnlyReason(): string {
    if (this.isPanaSent && !this.material) {
      return "Thùng đã gửi PanaCIM nhưng không còn trong kho PanaCIM — chỉ xem.";
    }
    if (!this.isPanaSent && this.orderCompleted) {
      return "Đơn TBGH đã hoàn thành — chỉ xem.";
    }
    return "";
  }

  get deliveryId(): number | null {
    return this.label ? deliveryIdOf(this.label) : null;
  }

  get reelId(): string {
    return toText(this.material?.materialIdentifier ?? this.label?.reelId);
  }

  get status(): string {
    const m = this.material;
    return m ? toText(m.calculatedStatus || m.status) : "";
  }

  get fields(): InfoField[] {
    const m = this.material;
    const l = this.label;
    const qty = m
      ? `${toText(m.availableQuantity) || "—"} / ${toText(m.quantity) || "—"}`
      : toText(l?.initialQuantity);
    return [
      { label: "Mã SAP", value: this.sapCode },
      { label: "Part Number", value: toText(m?.partNumber ?? l?.partNumber) },
      { label: "Tên hàng hóa", value: this.itemName, wide: true },
      { label: "Lot", value: toText(m?.lotNumber ?? l?.lot) },
      { label: "Vendor", value: toText(l?.vendor) },
      { label: m ? "SL còn / tổng" : "Số lượng", value: qty },
      { label: "Rank Áp", value: toText(l?.userData1) },
      { label: "Rank màu", value: toText(l?.userData2) },
      { label: "Rank Quang", value: toText(l?.userData3) },
      { label: "User Data 4", value: toText(m?.userData4 ?? l?.userData4) },
      { label: "Mã PO", value: toText(m?.userData5 ?? l?.userData5) },
      { label: "MSL", value: toText(l?.msdLevel) },
      {
        label: "Vị trí kho",
        value: m ? toText(m.locationName) : l ? boxLocation(l) : "",
      },
      { label: "NSX", value: this.displayDate(l?.manufacturingDate) },
      {
        label: "HSD",
        value: m
          ? this.timestampToDate.transform(m.expirationDate)
          : this.displayDate(l?.expirationDate),
      },
    ];
  }

  private get sapCode(): string {
    return (
      toText(this.label?.sapCode) ||
      toText(this.material?.userData4).split("-")[0]
    );
  }

  ngAfterViewInit(): void {
    this.focusInput();
  }

  setMode(mode: QuickScanMode): void {
    this.mode = mode;
    this.reset();
  }

  onSubmit(): void {
    const raw = this.code.trim();
    if (!raw || this.busy || this.saving) {
      return;
    }
    this.busy = true;
    this.error = "";
    this.clearResult();
    const lookup$: Observable<BoxResult | number | null> =
      this.mode === "pallet" ? this.findByPallet(raw) : this.findByBox(raw);
    lookup$
      .pipe(
        finalize(() => {
          this.busy = false;
          this.code = "";
          this.cdr.markForCheck();
          this.focusInput();
        }),
      )
      .subscribe({
        next: (found) => {
          if (typeof found === "number") {
            this.dialogRef.close({ deliveryId: found });
          } else if (found) {
            this.showResult(found);
          } else {
            this.error =
              this.mode === "pallet"
                ? `Không tìm thấy đơn TBGH của pallet "${raw}".`
                : `Không tìm thấy thùng "${raw}" trong kho PanaCIM lẫn tem NCC.`;
          }
        },
        error: () => {
          this.error = `Lỗi khi tra mã "${raw}".`;
        },
      });
  }

  openOrder(): void {
    const id = this.deliveryId;
    if (id !== null) {
      this.dialogRef.close({ deliveryId: id });
    }
  }

  startEdit(): void {
    if (!this.canEdit) {
      return;
    }
    const m = this.material;
    const l = this.label;
    this.form = {
      partNumber: toText(l?.partNumber ?? m?.partNumber),
      lot: toText(m?.lotNumber ?? l?.lot),
      vendor: toText(l?.vendor),
      quantity: toText(l?.initialQuantity),
      rankAp: toText(l?.userData1),
      rankMau: toText(l?.userData2),
      rankQuang: toText(l?.userData3),
      userData4: toText(l?.userData4 ?? m?.userData4),
      po: toText(m?.userData5 ?? l?.userData5),
      msl: toText(l?.msdLevel),
      location: l ? boxLocation(l) : "",
      mfg: toDateInputValue(l?.manufacturingDate),
      exp: toDateInputValue(l?.expirationDate),
    };
    this.locationOptions = [];
    this.error = "";
    this.notice = "";
    this.editing = true;
  }

  cancelEdit(): void {
    if (!this.saving) {
      this.editing = false;
      this.error = "";
    }
  }

  onLocationInput(value: string): void {
    const term = value.trim();
    const seq = ++this.locationSeq;
    if (!term) {
      this.locationOptions = [];
      return;
    }
    void this.warehouseCache
      .searchByName(term)
      .then((list) => {
        if (seq === this.locationSeq) {
          this.locationOptions = list
            .slice(0, 30)
            .map((w) => toText(w.locationFullName || w.locationName));
          this.cdr.markForCheck();
        }
      })
      .catch(() => {
        this.locationOptions = [];
      });
  }

  save(): void {
    if (this.saving || !this.canEdit) {
      return;
    }
    if (this.isPanaSent) {
      this.saveTrace();
    } else {
      this.saveLabel();
    }
  }

  /** Thùng đã gửi PanaCIM: SL / vị trí / HSD qua dialog cập nhật của Danh sách vật tư */
  openPanaUpdate(): void {
    const m = this.material;
    if (!m || this.saving) {
      return;
    }
    const ref = this.materialUpdateService.openEditSelectedDialog([m]);
    ref?.afterClosed().subscribe((result: any) => {
      if (!result?.updatedItems?.length) {
        return;
      }
      const autoApprove = result.approved === true && !!result.autoApprove;
      this.saving = true;
      this.error = "";
      this.notice = "";
      this.cdr.markForCheck();
      this.accountService
        .getAuthenticationState()
        .pipe(
          take(1),
          switchMap((account): Observable<unknown> => {
            const user = account?.login ?? "unknown";
            return autoApprove
              ? this.materialService.postApproveInventoryUpdate(
                  null,
                  {
                    updatedItems: result.updatedItems,
                    selectedWarehouse: result.selectedWarehouse,
                    approvers: result.approvers ?? [],
                  },
                  user,
                )
              : this.materialService.postInventoryUpdateRequest(result, user);
          }),
          finalize(() => {
            this.saving = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: () => {
            this.notice = autoApprove
              ? "Đã cập nhật PanaCIM."
              : "Đã gửi yêu cầu cập nhật, chờ phê duyệt.";
            this.refreshMaterial();
          },
          error: () => {
            this.error = "Cập nhật PanaCIM thất bại.";
          },
        });
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  /** Thùng đã gửi PanaCIM: sửa Lot / Mã PO trên trace PanaCIM, đồng bộ tem NCC */
  private saveTrace(): void {
    const m = this.material;
    if (!m) {
      return;
    }
    const lot = this.form.lot.trim();
    const po = this.form.po.trim();
    const lotChanged = lot !== toText(m.lotNumber);
    const poChanged = po !== toText(m.userData5);
    if (!lotChanged && !poChanged) {
      this.editing = false;
      return;
    }
    if (lotChanged && !lot) {
      this.error = "Lot không được để trống.";
      return;
    }
    this.saving = true;
    this.error = "";
    this.accountService
      .getAuthenticationState()
      .pipe(
        take(1),
        switchMap((account) =>
          this.materialService.updateInventoryTrace(m.materialIdentifier, {
            lot: lotChanged ? lot : null,
            userData5: poChanged ? po : null,
            updatedBy: account?.login ?? "unknown",
          }),
        ),
        switchMap((updated) => {
          this.material = { ...m, ...(updated ?? {}) };
          const l = this.label;
          if (!l) {
            return of(true);
          }
          return this.infoTemNccService
            .updateVendorLabelInfo({
              ...l,
              lot: lotChanged ? lot : l.lot,
              userData5: poChanged ? orNull(po) : l.userData5,
              palletBoxMapping: undefined,
            })
            .pipe(
              map((saved) => {
                this.label = { ...l, ...(saved ?? {}) };
                return true;
              }),
              catchError(() => of(false)),
            );
        }),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (labelSynced) => {
          this.editing = false;
          this.notice = labelSynced
            ? "Đã cập nhật Lot / Mã PO trên PanaCIM."
            : "Đã cập nhật PanaCIM, nhưng lưu tem NCC thất bại.";
        },
        error: (err: HttpErrorResponse) => {
          this.error =
            typeof err.error === "string" && err.error
              ? err.error
              : "Cập nhật Lot / Mã PO trên PanaCIM thất bại.";
        },
      });
  }

  /** Thùng chưa gửi PanaCIM: sửa tem NCC */
  private saveLabel(): void {
    const l = this.label;
    if (!l) {
      return;
    }
    const f = this.form;
    const qty = Number(f.quantity);
    if (!(qty > 0)) {
      this.error = "Số lượng phải lớn hơn 0.";
      return;
    }
    this.saving = true;
    this.error = "";
    this.infoTemNccService
      .updateVendorLabelInfo({
        ...l,
        partNumber: orNull(f.partNumber),
        lot: orNull(f.lot),
        vendor: orNull(f.vendor),
        initialQuantity: qty,
        userData1: orNull(f.rankAp),
        userData2: orNull(f.rankMau),
        userData3: orNull(f.rankQuang),
        userData4: orNull(f.userData4),
        userData5: orNull(f.po),
        msdLevel: orNull(f.msl),
        ...locationFields(f.location),
        manufacturingDate: orNull(fromDateInputValue(f.mfg)),
        expirationDate: orNull(fromDateInputValue(f.exp)),
        palletBoxMapping: undefined,
      })
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (saved) => {
          this.label = { ...l, ...(saved ?? {}) };
          this.editing = false;
          this.notice = "Đã cập nhật tem NCC.";
        },
        error: () => {
          this.error = "Cập nhật tem NCC thất bại.";
        },
      });
  }

  private refreshMaterial(): void {
    const id = this.material?.materialIdentifier;
    if (!id) {
      return;
    }
    this.materialService
      .getInventoryScanById(id.toLowerCase())
      .pipe(catchError(() => of(undefined)))
      .subscribe((m) => {
        if (m) {
          this.material = m;
          this.cdr.markForCheck();
        }
      });
  }

  private showResult(found: BoxResult): void {
    this.material = found.material;
    this.label = found.label;
    this.itemName = toText(found.material?.itemName);
    const sap = this.sapCode;
    const deliveryId = this.deliveryId;
    forkJoin({
      name:
        this.itemName || !sap
          ? of(this.itemName)
          : this.materialService.getItemDataByItemCode(sap).pipe(
              map((d) => toText(d?.itemName)),
              catchError(() => of("")),
            ),
      completed:
        deliveryId === null
          ? of(false)
          : this.infoTemNccService.getDeliveryNotification(deliveryId).pipe(
              map((d) => isOrderCompleted(d)),
              catchError(() => of(false)),
            ),
    }).subscribe(({ name, completed }) => {
      this.itemName = name;
      this.orderCompleted = completed;
      this.cdr.markForCheck();
    });
  }

  /** Cuộn PanaCIM + tem NCC theo mã scan; không có cả hai → null */
  private findByBox(raw: string): Observable<BoxResult | null> {
    return this.materialService
      .lookupInventoryByScan(raw, (id) =>
        this.materialService.getInventoryScanById(id.toLowerCase()),
      )
      .pipe(
        switchMap(({ item }) =>
          this.findLabel(raw, item?.materialIdentifier).pipe(
            map((label) =>
              (item ?? label) ? { material: item ?? null, label } : null,
            ),
          ),
        ),
      );
  }

  /** Pallet → đơn TBGH của thùng đầu tiên có đơn (tra lại theo ReelID nếu response thiếu id đơn) */
  private findByPallet(raw: string): Observable<number | null> {
    return this.infoTemNccService.getPalletBySerial(raw).pipe(
      switchMap((pallet) => {
        const boxes = pallet?.vendorLabelInfoList ?? [];
        const id = boxes.map(deliveryIdOf).find((v) => v !== null) ?? null;
        if (id !== null || !boxes.length) {
          return of(id);
        }
        return this.findLabel(toText(boxes[0].reelId)).pipe(
          map((label) => (label ? deliveryIdOf(label) : null)),
        );
      }),
    );
  }

  /**
   * Tem NCC theo nguyên chuỗi scan (ReelID / QR), không có thì theo ReelID trước dấu #,
   * rồi theo mã cuộn PanaCIM. Ưu tiên tem có đơn.
   */
  private findLabel(
    raw: string,
    materialId?: string,
  ): Observable<VendorLabelInfoDto | null> {
    const codes = [
      ...new Set(
        [raw, extractReelIdBeforeHash(raw), toText(materialId)].filter(Boolean),
      ),
    ];
    const byCode = (i: number): Observable<VendorLabelInfoDto | null> =>
      i >= codes.length
        ? of(null)
        : this.infoTemNccService.lookupVendorLabelInfos(codes[i]).pipe(
            catchError(() => of<VendorLabelInfoDto[]>([])),
            switchMap((list) =>
              list.length
                ? of(list.find((r) => deliveryIdOf(r) !== null) ?? list[0])
                : byCode(i + 1),
            ),
          );
    return byCode(0);
  }

  /** Ngày tem NCC (yyyyMMdd) → dd/MM/yyyy */
  private displayDate(value: string | null | undefined): string {
    const iso = toDateInputValue(value);
    return iso ? iso.split("-").reverse().join("/") : toText(value);
  }

  private clearResult(): void {
    this.material = null;
    this.label = null;
    this.itemName = "";
    this.orderCompleted = false;
    this.editing = false;
    this.notice = "";
  }

  private reset(): void {
    this.code = "";
    this.error = "";
    this.clearResult();
    this.focusInput();
  }

  private focusInput(): void {
    setTimeout(() => this.scanInput?.nativeElement.focus());
  }
}

function deliveryIdOf(rec: VendorLabelInfoDto): number | null {
  return rec.deliveryNotificationId ?? rec.deliveryNotification?.id ?? null;
}

function orNull(value: string): string | null {
  const v = value.trim();
  return v ? v : null;
}

function emptyForm(): EditForm {
  return {
    partNumber: "",
    lot: "",
    vendor: "",
    quantity: "",
    rankAp: "",
    rankMau: "",
    rankQuang: "",
    userData4: "",
    po: "",
    msl: "",
    location: "",
    mfg: "",
    exp: "",
  };
}

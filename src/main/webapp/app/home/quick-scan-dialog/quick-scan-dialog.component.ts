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
import { Observable, of } from "rxjs";
import { catchError, finalize, map, switchMap } from "rxjs/operators";
import {
  ListMaterialService,
  RawGraphQLMaterial,
} from "app/entities/list-material/services/list-material.service";
import { extractReelIdBeforeHash } from "app/entities/list-material/services/scan-code.util";
import {
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "app/entities/info-tem-ncc/services/info-tem-ncc.service";

export type QuickScanMode = "box" | "pallet";

/** Đóng dialog với id đơn (TBGH) → trang chủ mở màn scan của đơn đó */
export interface QuickScanResult {
  deliveryId: number;
}

/**
 * Scan nhanh ở trang chủ:
 *  - Thùng: tra PanaCIM như ô scan ở Danh sách vật tư → có thì hiện thông tin vật tư;
 *    không có thì tra tem NCC (vendor-label-infos) → mở đơn TBGH chứa thùng để scan tiếp.
 *  - Pallet: tra pallet theo mã → đơn TBGH của các thùng trên pallet → mở đơn đó.
 */
@Component({
  selector: "jhi-quick-scan-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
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
  material: RawGraphQLMaterial | null = null;

  constructor(
    private dialogRef: MatDialogRef<QuickScanDialogComponent, QuickScanResult>,
    private materialService: ListMaterialService,
    private infoTemNccService: InfoTemNccService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngAfterViewInit(): void {
    this.focusInput();
  }

  setMode(mode: QuickScanMode): void {
    this.mode = mode;
    this.reset();
  }

  onSubmit(): void {
    const raw = this.code.trim();
    if (!raw || this.busy) {
      return;
    }
    this.busy = true;
    this.error = "";
    this.material = null;
    const lookup$ =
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
            this.material = found;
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

  close(): void {
    this.dialogRef.close();
  }

  /** Vật tư trong PanaCIM, không có → id đơn TBGH của tem NCC, không có nữa → null */
  private findByBox(
    raw: string,
  ): Observable<RawGraphQLMaterial | number | null> {
    return this.materialService
      .lookupInventoryByScan(raw, (id) =>
        this.materialService.getInventoryScanById(id.toLowerCase()),
      )
      .pipe(
        switchMap(({ item }) =>
          item ? of(item) : this.findDeliveryByCode(raw),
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
        return this.findDeliveryByCode(toText(boxes[0].reelId));
      }),
    );
  }

  /** Tem NCC theo nguyên chuỗi scan (ReelID / QR), không có thì theo ReelID trước dấu # */
  private findDeliveryByCode(raw: string): Observable<number | null> {
    const reelId = extractReelIdBeforeHash(raw);
    const byCode = (code: string): Observable<number | null> =>
      this.infoTemNccService.lookupVendorLabelInfos(code).pipe(
        map((list) => list.map(deliveryIdOf).find((v) => v !== null) ?? null),
        catchError(() => of(null)),
      );
    return byCode(raw).pipe(
      switchMap((id) =>
        id !== null || !reelId || reelId === raw ? of(id) : byCode(reelId),
      ),
    );
  }

  private reset(): void {
    this.code = "";
    this.error = "";
    this.material = null;
    this.focusInput();
  }

  private focusInput(): void {
    setTimeout(() => this.scanInput?.nativeElement.focus());
  }
}

function deliveryIdOf(rec: VendorLabelInfoDto): number | null {
  return rec.deliveryNotificationId ?? rec.deliveryNotification?.id ?? null;
}

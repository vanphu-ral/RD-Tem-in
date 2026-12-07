import { from, Observable, of } from "rxjs";
import { catchError, concatMap, map, toArray } from "rxjs/operators";
import { WarehouseExportService } from "app/entities/warehouse-export/warehouse-export.service";
import {
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../services/info-tem-ncc.service";
import {
  isSendFlagOn,
  SendBoxEntry,
  SendResult,
  VendorLabelSendService,
} from "../services/vendor-label-send.service";

/** Tem đã gửi PanaCIM (= đã nhập kho) */
export function isPanaSent(
  rec: Pick<VendorLabelInfoDto, "panaSendStatus">,
): boolean {
  return isSendFlagOn(rec.panaSendStatus);
}

/** Gửi PanaCIM thật (CSV) cho tem vật tư không xác định — thành công thì đánh dấu panaSendStatus */
export function sendUnknownPanacim(
  sendService: VendorLabelSendService,
  entries: SendBoxEntry[],
  fileTag: string,
): Observable<SendResult> {
  return entries.length
    ? sendService.sendPanacim(entries, fileTag)
    : of({ count: 0, statusSaved: true });
}

export interface PanaSplitResult {
  /** Thùng con đã tách trên PanaCIM (đã đánh dấu panaSendStatus) */
  done: VendorLabelInfoDto[];
  /** Tách lỗi — DB cần hoàn lại */
  failed: { rec: VendorLabelInfoDto; error: string }[];
  /** Đã gửi tách nhưng chưa tra được mã mới trong kho */
  warnings: string[];
}

/**
 * Tem đại diện đã nằm trên PanaCIM → tách lần lượt từng thùng con ra khỏi tem đại diện
 * (SplitQuantity, phần tách ở lại vị trí hiện tại). Không bao giờ lỗi: kết quả chia done / failed.
 */
export function splitChildrenOnPanacim(
  exportService: WarehouseExportService,
  infoTemNccService: InfoTemNccService,
  rep: VendorLabelInfoDto,
  children: VendorLabelInfoDto[],
  comment: string,
): Observable<PanaSplitResult> {
  return from(children).pipe(
    concatMap((child) =>
      exportService
        .splitReelOnPana({
          reelId: toText(rep.reelId),
          splitQty: Number(child.initialQuantity ?? 0),
          newReelId: toText(child.reelId),
          comment,
        })
        .pipe(
          concatMap((res) => {
            if (res.error && !res.uncertain) {
              return of({ child, error: res.error, warning: "" });
            }
            const marked = { ...child, panaSendStatus: true };
            return infoTemNccService.updateVendorLabelInfo(marked).pipe(
              map(() => ({
                child: marked,
                error: "",
                warning: res.error ?? "",
              })),
              catchError(() =>
                of({ child: marked, error: "", warning: res.error ?? "" }),
              ),
            );
          }),
          catchError(() =>
            of({
              child,
              error: `Tách "${toText(child.reelId)}" trên PanaCIM thất bại.`,
              warning: "",
            }),
          ),
        ),
    ),
    toArray(),
    map((list) => ({
      done: list.filter((x) => !x.error).map((x) => x.child),
      failed: list
        .filter((x) => x.error)
        .map((x) => ({ rec: x.child, error: x.error })),
      warnings: list.map((x) => x.warning).filter(Boolean),
    })),
  );
}

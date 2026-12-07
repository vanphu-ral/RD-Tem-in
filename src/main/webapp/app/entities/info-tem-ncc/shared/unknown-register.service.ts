import { Injectable } from "@angular/core";
import { forkJoin, Observable, of, throwError } from "rxjs";
import { catchError, map, switchMap } from "rxjs/operators";
import { ManagerTemNccService } from "app/entities/list-material/services/info-tem-ncc.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import { WarehouseExportService } from "app/entities/warehouse-export/warehouse-export.service";
import {
  CreateVendorLabelInfoPayload,
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../services/info-tem-ncc.service";
import {
  buildSplitInventoryPayload,
  SPLIT_BUSINESS_TYPE,
  SplitInventoryService,
} from "./split-inventory.service";
import {
  canTakeRescanBox,
  checkRescanBox,
  readUnknownMeta,
  RescanBox,
  writeUnknownMeta,
} from "./unknown-material.util";
import { isPanaSent, splitChildrenOnPanacim } from "./unknown-panacim";
import {
  normalizeVendorDateToYyyyMmDd,
  parseVendorQrByMappingConfig,
  VendorQrMappingConfig,
} from "./vendor-qr-mapping.util";

/** Thùng thật đọc từ QR + các trường ghi vào bản ghi thùng */
export interface ParsedUnknownBox {
  box: RescanBox;
  fields: Partial<CreateVendorLabelInfoPayload>;
}

export interface RegisteredBox {
  child: VendorLabelInfoDto;
  rep: VendorLabelInfoDto;
  /** Đã gửi tách PanaCIM nhưng chưa xác nhận được mã mới */
  warning: string;
}

/**
 * Đăng ký thùng thật vào tem đại diện (quét bù ở chi tiết nhập tem NCC / tự nhận lúc cấp phát):
 * tạo thùng → trừ tem đại diện → tem đại diện đã nhập kho thì tách trên PanaCIM → lịch sử tách.
 * Bước sau lỗi thì hoàn các bước trước để SL không bị tính 2 lần.
 */
@Injectable({ providedIn: "root" })
export class UnknownRegisterService {
  constructor(
    private infoTemNccService: InfoTemNccService,
    private exportService: WarehouseExportService,
    private splitInventoryService: SplitInventoryService,
    private managerTemNccService: ManagerTemNccService,
  ) {}

  /** Đọc QR thùng theo kịch bản scan; thiếu trường thì lấy theo tem đại diện */
  parseBox(
    raw: string,
    config: VendorQrMappingConfig,
    rep: VendorLabelInfoDto,
  ): ParsedUnknownBox {
    const f = parseVendorQrByMappingConfig(raw, config);
    const mfg = normalizeVendorDateToYyyyMmDd(f["manufacturingDate"] ?? "");
    const exp = normalizeVendorDateToYyyyMmDd(f["expirationDate"] ?? "");
    return {
      box: {
        reelId: toText(f["reelId"]),
        partNumber: toText(f["partNumber"]),
        sapCode: toText(f["sapCode"]),
        quantity: Number(f["initialQuantity"]) || 0,
      },
      fields: {
        lot: toText(f["lotNumber"]) || toText(f["lot"]) || toText(rep.lot),
        vendorQrCode: raw,
        manufacturingDate: mfg || toText(rep.manufacturingDate),
        expirationDate: exp || toText(rep.expirationDate),
        vendor: toText(f["vendor"]) || toText(rep.vendor),
      },
    };
  }

  registerBox(params: {
    rep: VendorLabelInfoDto;
    box: RescanBox;
    fields: Partial<CreateVendorLabelInfoPayload>;
    user: string;
    materialName: string;
    comment: string;
  }): Observable<RegisteredBox> {
    const { rep, box, fields, user } = params;
    const meta = readUnknownMeta(rep);
    if (!meta) {
      return throwError(() => new Error("Tem đại diện không hợp lệ."));
    }
    // PanaCIM không tách hết được cả tem → thùng cuối dùng luôn tem đại diện
    const onPana = isPanaSent(rep);
    if (onPana && box.quantity >= Number(rep.initialQuantity ?? 0)) {
      return throwError(
        () =>
          new Error(
            "Thùng cuối bằng đúng phần còn lại của tem đại diện đã nhập kho — PanaCIM không tách hết được. Dùng tem đại diện cho thùng này.",
          ),
      );
    }
    const payload: CreateVendorLabelInfoPayload = {
      ...this.toPayload(rep),
      reelId: box.reelId,
      partNumber: box.partNumber || toText(rep.partNumber) || null,
      initialQuantity: box.quantity,
      ...fields,
      status: null,
      createdBy: user || null,
      createdAt: null,
      updatedBy: null,
      updatedAt: null,
      vendorAdditionalData: null,
      panaSendStatus: null,
      // SL thùng đã nằm trong tem đại diện: tem đã gửi SAP thì thùng không gửi lại
      sapSendStatus: rep.sapSendStatus ?? null,
      deliveryNotificationId:
        rep.deliveryNotificationId ?? rep.deliveryNotification?.id ?? null,
      sapPor1Id: rep.sapPor1Id ?? rep.sapPor1?.id ?? null,
    };
    const updatedRep: VendorLabelInfoDto = {
      ...rep,
      initialQuantity: Math.max(
        0,
        Number(rep.initialQuantity ?? 0) - box.quantity,
      ),
      updatedBy: user || null,
      vendorAdditionalData: writeUnknownMeta({
        ...meta,
        boxes: Math.max(0, meta.boxes - 1),
        scanned: (meta.scanned ?? 0) + 1,
      }),
    };

    return this.createBox(payload, toText(rep.serialPallet)).pipe(
      switchMap((child) =>
        this.infoTemNccService.updateVendorLabelInfo(updatedRep).pipe(
          map((saved) => ({ child, rep: { ...updatedRep, ...(saved ?? {}) } })),
          // Trừ tem đại diện lỗi → xóa thùng vừa tạo
          catchError((err: unknown) =>
            this.deleteQuietly(child).pipe(
              switchMap(() => throwError(() => err)),
            ),
          ),
        ),
      ),
      switchMap((res) =>
        onPana
          ? this.splitOnPana(rep, res.child, res.rep, user, params.comment)
          : of({ ...res, warning: "" }),
      ),
      map((res) => {
        this.saveHistory(res.child, res.rep, user, params);
        return res;
      }),
      catchError((err: unknown) => {
        const status = (err as { status?: number })?.status;
        return throwError(
          () =>
            new Error(
              status === 400 || status === 409
                ? `Lưu thùng lỗi — có thể mã ${box.reelId} đã dùng ở đơn khác.`
                : err instanceof Error
                  ? err.message
                  : resolveHttpErrorMessage(err, "Lưu thùng thất bại."),
            ),
        );
      }),
    );
  }

  /**
   * Cấp phát: mã thùng chưa có trong kho → tìm tem đại diện "có tem, chưa quét" đã nhập kho
   * khớp thùng (kịch bản scan theo NCC của tem đại diện, cùng vật tư, SL nhỏ hơn phần còn lại).
   * null = không khớp tem nào; lỗi = khớp nhiều tem / không tra được.
   */
  findRepForScan(
    raw: string,
  ): Observable<(ParsedUnknownBox & { rep: VendorLabelInfoDto }) | null> {
    if (!raw.includes("#")) {
      return of(null);
    }
    return forkJoin([
      this.infoTemNccService.getUnknownVendorLabelInfos(),
      this.managerTemNccService.getTemIdentificationScenarios(),
    ]).pipe(
      switchMap(([labels, scenarios]) => {
        // Chỉ tem đại diện còn thiếu thùng (đủ số thùng khai báo → không tự nhận)
        const reps = labels.filter((r) => canTakeRescanBox(r) && isPanaSent(r));
        const configs = new Map<string, VendorQrMappingConfig>();
        for (const s of scenarios) {
          try {
            configs.set(s.vendorCode, JSON.parse(s.mappingConfig));
          } catch {
            // kịch bản lỗi → bỏ qua
          }
        }
        const candidates = reps
          .map((rep) => {
            const config = configs.get(toText(rep.vendor));
            return config?.fieldMappings?.length
              ? { rep, ...this.parseBox(raw, config, rep) }
              : null;
          })
          .filter(
            (c): c is ParsedUnknownBox & { rep: VendorLabelInfoDto } =>
              !!c && !!c.box.reelId && c.box.quantity > 0,
          );
        if (!candidates.length) {
          return of(null);
        }
        const saps = [...new Set(candidates.map((c) => toText(c.rep.sapCode)))];
        return forkJoin(
          saps.map((sap) =>
            this.infoTemNccService
              .getPartNumbersBySapCode(sap)
              .pipe(catchError(() => of([] as string[]))),
          ),
        ).pipe(
          map((partLists) => {
            const partsBySap = new Map(saps.map((s, i) => [s, partLists[i]]));
            const matches = candidates.filter(
              (c) =>
                !checkRescanBox(
                  {
                    sapCode: toText(c.rep.sapCode),
                    partNumbers: [
                      toText(c.rep.partNumber),
                      ...(partsBySap.get(toText(c.rep.sapCode)) ?? []),
                    ].filter(Boolean),
                    remaining: Number(c.rep.initialQuantity ?? 0) - 1,
                  },
                  c.box,
                  new Set(),
                ),
            );
            if (matches.length > 1) {
              throw new Error(
                `Thùng khớp ${matches.length} tem đại diện (${matches
                  .map((m) => toText(m.rep.reelId))
                  .join(", ")}) — quét bù ở chi tiết nhập tem NCC.`,
              );
            }
            return matches[0] ?? null;
          }),
        );
      }),
    );
  }

  // ==================== Private ====================

  /** Tách thùng khỏi tem đại diện trên PanaCIM; lỗi → xóa thùng, trả tem đại diện như cũ */
  private splitOnPana(
    original: VendorLabelInfoDto,
    child: VendorLabelInfoDto,
    savedRep: VendorLabelInfoDto,
    user: string,
    comment: string,
  ): Observable<RegisteredBox> {
    return splitChildrenOnPanacim(
      this.exportService,
      this.infoTemNccService,
      original,
      [child],
      comment,
    ).pipe(
      switchMap((res) => {
        if (!res.failed.length) {
          return of({
            child: res.done[0],
            rep: savedRep,
            warning: res.warnings[0] ?? "",
          });
        }
        const error = new Error(res.failed[0].error);
        return this.deleteQuietly(child).pipe(
          switchMap(() =>
            this.infoTemNccService.updateVendorLabelInfo({
              ...original,
              updatedBy: user || null,
            }),
          ),
          catchError(() => of(null)),
          switchMap(() => throwError(() => error)),
        );
      }),
    );
  }

  private deleteQuietly(child: VendorLabelInfoDto): Observable<unknown> {
    return child.id
      ? this.infoTemNccService
          .deleteVendorLabelInfo(child.id)
          .pipe(catchError(() => of(null)))
      : of(null);
  }

  private createBox(
    payload: CreateVendorLabelInfoPayload,
    palletCode: string,
  ): Observable<VendorLabelInfoDto> {
    const merge = (
      saved: VendorLabelInfoDto | undefined,
    ): VendorLabelInfoDto => ({
      ...payload,
      ...(saved ?? {}),
      id: saved?.id ?? 0,
      serialPallet: palletCode || null,
      deliveryNotificationId:
        saved?.deliveryNotificationId ?? payload.deliveryNotificationId,
      sapPor1Id: saved?.sapPor1Id ?? payload.sapPor1Id,
    });
    return palletCode
      ? this.infoTemNccService
          .createPalletVendorLabelInfos({
            serialPallet: palletCode,
            vendorLabelInfoList: [payload],
          })
          .pipe(
            map((list) =>
              merge(list.find((r) => toText(r.reelId) === payload.reelId)),
            ),
          )
      : this.infoTemNccService
          .createVendorLabelInfo(payload)
          .pipe(map((saved) => merge(saved ?? undefined)));
  }

  /** Lịch sử tách: thùng thật có cha = tem đại diện (lỗi bỏ qua) */
  private saveHistory(
    child: VendorLabelInfoDto,
    rep: VendorLabelInfoDto,
    user: string,
    params: { materialName: string; comment: string },
  ): void {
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
          user: user || "unknown",
          overrides: {
            spMaterialName: params.materialName || null,
            comments: params.comment.slice(0, 50),
          },
        }),
      )
      .subscribe({ error: () => undefined });
  }

  /** Bản ghi DTO → payload tạo mới (bỏ id / quan hệ lồng nhau) */
  private toPayload(r: VendorLabelInfoDto): CreateVendorLabelInfoPayload {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const {
      id,
      deliveryNotification,
      sapPor1,
      serialPallet,
      palletBoxMappingId,
      palletBoxMapping,
      ...rest
    } = r;
    return rest;
  }
}

import {
  DeliveryNotificationDetailDto,
  DeliveryNotificationDto,
  toText,
  VendorLabelInfoDto,
} from "../services/info-tem-ncc.service";
import { readUnknownMeta } from "./unknown-material.util";

/** Trạng thái đơn đã hoàn thành (list hiển thị "Đã hoàn thành" khi status = COMPLETED) */
export const DELIVERY_STATUS_COMPLETED = "COMPLETED";

/** Đơn đã có thùng scan vào (tạo đơn = New → scan thùng đầu tiên = SCANNING → Hoàn thành = COMPLETED) */
export const DELIVERY_STATUS_SCANNING = "SCANNING";

/** Cờ đã gửi có thể là boolean / string / number — rỗng, false, 0 = chưa gửi */
function isFlagOn(value: unknown): boolean {
  const t = toText(value).toLowerCase();
  return t !== "" && t !== "false" && t !== "0";
}

/**
 * Thùng phải gửi PanaCIM trước khi hoàn thành đơn: thùng thường (có tem thật) và tem vật tư
 * không xác định đã in. Tem không xác định chưa in (chỉ khai báo SL) → chỉ cần gửi SAP.
 */
export function needsPanaToComplete(box: VendorLabelInfoDto): boolean {
  const meta = readUnknownMeta(box);
  return !meta || meta.printed;
}

export interface OrderCompletionCheck {
  /** Lý do không cho hoàn thành (rỗng = được hoàn thành) */
  blockers: string[];
  /** Vật tư nhận thiếu so với PO — vẫn cho hoàn thành, chỉ hiện để người dùng xác nhận */
  shortages: string[];
}

/**
 * Kiểm tra trước khi hoàn thành đơn. Chặn khi:
 *  - đơn chưa có PO / vật tư
 *  - thùng nào chưa gửi SAP; thùng cần PanaCIM ({@link needsPanaToComplete}) chưa gửi PanaCIM
 *  - còn thùng trong "Hàng chờ vật tư" (chưa có PO)
 * Nhận thiếu SL theo PO không chặn (kho được chốt hoàn thành với SL thực nhận) → `shortages`.
 * `allBoxes` = mọi thùng của đơn (GET vendor-label-infos theo đơn) — để bắt thùng hàng chờ.
 */
export function checkOrderCompletion(
  detail: DeliveryNotificationDetailDto,
  allBoxes: VendorLabelInfoDto[],
): OrderCompletionCheck {
  const reasons: string[] = [];
  const shortages: string[] = [];
  const lines = detail.sapPor1R1List ?? [];
  if (!lines.length) {
    return { blockers: ["Đơn chưa có PO / vật tư nào."], shortages };
  }

  const lineIds = new Set(lines.map((l) => l.id));
  const boxesOfLine = new Map<number, VendorLabelInfoDto[]>();
  const queued: VendorLabelInfoDto[] = [];
  const source = allBoxes.length
    ? allBoxes
    : lines.flatMap((l) => l.vendorLabelInfoList ?? []);
  for (const b of source) {
    const lineId = b.sapPor1Id ?? null;
    if (lineId !== null && lineIds.has(lineId)) {
      boxesOfLine.set(lineId, [...(boxesOfLine.get(lineId) ?? []), b]);
    } else {
      queued.push(b);
    }
  }

  // 1. Nhận thiếu SL theo dòng PO → chỉ cảnh báo
  for (const l of lines) {
    const need = Number(l.quantity ?? 0);
    const got = (boxesOfLine.get(l.id) ?? []).reduce(
      (s, b) => s + Number(b.initialQuantity ?? 0),
      0,
    );
    if (need > 0 && got < need) {
      const name = toText(l.dscription);
      shortages.push(
        `PO ${toText(l.docEntry) || "—"} · ${toText(l.itemCode) || "—"}${name ? ` (${name})` : ""}: nhận ${got}/${need}.`,
      );
    }
  }

  // 2. Đã gửi SAP / PanaCIM (thùng đã gán PO)
  const assigned = [...boxesOfLine.values()].flat();
  const noSap = assigned.filter((b) => !isFlagOn(b.sapSendStatus)).length;
  const panaBoxes = assigned.filter(needsPanaToComplete);
  const noPana = panaBoxes.filter((b) => !isFlagOn(b.panaSendStatus)).length;
  if (noSap) {
    reasons.push(`Còn ${noSap}/${assigned.length} thùng chưa gửi SAP.`);
  }
  if (noPana) {
    reasons.push(`Còn ${noPana}/${panaBoxes.length} thùng chưa gửi PanaCIM.`);
  }

  // 3. Thùng chưa có PO
  if (queued.length) {
    reasons.push(
      `Còn ${queued.length} thùng trong "Hàng chờ vật tư" (chưa có PO) — gán PO hoặc xóa trước.`,
    );
  }
  return { blockers: reasons, shortages };
}

/** Payload PUT /delivery-notifications/{id} đánh dấu đơn đã hoàn thành */
export function buildCompletedOrderPayload(
  detail: DeliveryNotificationDetailDto,
): DeliveryNotificationDto {
  return buildOrderStatusPayload(detail, DELIVERY_STATUS_COMPLETED);
}

/**
 * Payload PUT /delivery-notifications/{id} đổi trạng thái đơn.
 * Chỉ gửi các trường backend nhận (DTO không cho trường lạ — vd sapPor1R1List).
 */
export function buildOrderStatusPayload(
  detail: DeliveryNotificationDetailDto,
  status: string,
): DeliveryNotificationDto {
  const payload: DeliveryNotificationDto = {
    id: detail.id,
    deliveryNotificationCode: detail.deliveryNotificationCode,
    invoiceNumber: detail.invoiceNumber,
    contractCode: detail.contractCode,
    vendorCode: detail.vendorCode,
    vendorName: detail.vendorName,
    contNo: detail.contNo,
    entryDate: detail.entryDate,
    actualEntryDate: detail.actualEntryDate ?? null,
    numberOfPo: detail.numberOfPo,
    status,
    source: detail.source ?? null,
    // Giữ nguyên các trường mới của đơn
    deliveryId: detail.deliveryId,
    type: detail.type,
    noticeDate: detail.noticeDate,
    factory: detail.factory,
    // PUT ghi đè cả đơn → giữ tiếp nhận / đầu mối, không bị xoá khi đổi trạng thái
    receivingStation: detail.receivingStation,
    assignee: detail.assignee,
    employee: detail.employee,
    deletedAt: detail.deletedAt,
    deletedBy: detail.deletedBy,
    createdBy: detail.createdBy,
    createdAt: detail.createdAt,
  };
  // Backend đã có numberOfItem (trả về trong GET) → gửi lại giữ nguyên
  if (detail.numberOfItem !== undefined) {
    payload.numberOfItem = detail.numberOfItem;
  }
  if (detail.numberOfSapSubmissions !== undefined) {
    payload.numberOfSapSubmissions = detail.numberOfSapSubmissions;
  }
  return payload;
}

/** Ngày nhập thực tế hiển thị / gửi SAP: đã chốt → ngày đó, chưa chốt → ngày nhập của TBGH */
export function effectiveEntryDate(detail: DeliveryNotificationDto): string {
  return toText(detail.actualEntryDate) || toText(detail.entryDate);
}

/** Payload PUT đơn với ngày nhập thực tế mới (giữ nguyên trạng thái) */
export function buildActualEntryDatePayload(
  detail: DeliveryNotificationDetailDto,
  actualEntryDate: string,
): DeliveryNotificationDto {
  return buildOrderStatusPayload(
    { ...detail, actualEntryDate },
    toText(detail.status),
  );
}

/** Đơn chưa scan thùng nào (New / rỗng) → scan thùng đầu tiên cần chuyển sang SCANNING */
export function isOrderNew(detail: DeliveryNotificationDto): boolean {
  const status = toText(detail.status).toUpperCase();
  return status === "" || status === "NEW";
}

/** Đơn đã ở trạng thái hoàn thành */
export function isOrderCompleted(detail: DeliveryNotificationDto): boolean {
  return toText(detail.status).toUpperCase() === DELIVERY_STATUS_COMPLETED;
}

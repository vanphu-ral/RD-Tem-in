/**
 * Vật tư không xác định — thùng khai báo tay lúc dỡ hàng (không tem / có tem nhưng không quét được).
 *
 * Không thêm cột DB: thông tin riêng lưu dạng JSON ở vendor_additional_data
 * (cột này luồng scan / gửi PanaCIM / SAP không dùng), vd:
 *   {"vtkx":1,"kind":"REP","source":"HIDDEN","boxes":9,"printed":false,"note":"..."}
 * Trạng thái (Thiếu lot / Chờ quét / Xong) tính từ dữ liệu, không lưu.
 */
import { toText } from "../services/info-tem-ncc.service";
import { formatSplitTimestamp } from "./box-split.util";
import { QueueReason } from "./queue-reason.util";

/** BOX = tem từng thùng, REP = 1 tem thùng đại diện mang tổng SL */
export type UnknownKind = "BOX" | "REP";
/** NO_LABEL = thùng không có tem (sinh mã mới), HIDDEN = có tem NCC nhưng không quét được */
export type UnknownSource = "NO_LABEL" | "HIDDEN";

export interface UnknownMeta {
  kind: UnknownKind;
  source: UnknownSource;
  /** Số thùng tem đại diện còn đại diện (tem từng thùng = 1) */
  boxes: number;
  /** Tem đại diện (có tem bị khuất): số thùng đã quét bù */
  scanned?: number;
  printed: boolean;
  note: string;
}

const META_KEY = "vtkx";

interface MetaHolder {
  vendorAdditionalData?: string | null;
}

/** Đọc meta; bản ghi không phải vật tư không xác định → null */
export function readUnknownMeta(rec: MetaHolder): UnknownMeta | null {
  const raw = toText(rec.vendorAdditionalData);
  if (!raw.includes(`"${META_KEY}"`)) {
    return null;
  }
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (!o[META_KEY]) {
      return null;
    }
    return {
      kind: o["kind"] === "REP" ? "REP" : "BOX",
      source: o["source"] === "HIDDEN" ? "HIDDEN" : "NO_LABEL",
      boxes: Math.max(0, Number(o["boxes"]) || 0),
      scanned: Math.max(0, Number(o["scanned"]) || 0),
      printed: o["printed"] === true,
      note: toText(o["note"]),
    };
  } catch {
    return null;
  }
}

export function writeUnknownMeta(meta: UnknownMeta): string {
  return JSON.stringify({
    [META_KEY]: 1,
    kind: meta.kind,
    source: meta.source,
    boxes: meta.boxes,
    scanned: meta.scanned ?? 0,
    printed: meta.printed,
    note: meta.note,
  });
}

/**
 * Lot tự sinh của tem vật tư không xác định: yyyyMM + phần sau "/" của mã TBGH + mã vật tư
 * (VD TBGH IPR1226/0249, vật tư 00109304, tháng 12/2026 → 202612024900109304).
 * Mỗi mã vật tư trong 1 TBGH chỉ sinh 1 lot: khai báo lần sau dùng lại lot đã sinh (bên gọi lo).
 * Chỉ để chốt SL gửi SAP — thùng quét bù lưu lot thật trên tem.
 */
export function buildAutoLot(
  sapCode: string,
  deliveryNotice: string,
  date: Date = new Date(),
): string {
  const notice = toText(deliveryNotice);
  const suffix = notice.slice(notice.lastIndexOf("/") + 1);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}${month}${suffix}${toText(sapCode)}`;
}

/**
 * Lot của tem là lot tự sinh, không phải lot đọc trên thùng:
 * yyyyMM + đuôi TBGH + mã vật tư, hoặc dạng cũ yyyyMMdd + mã vật tư — đều bắt đầu bằng
 * 6 chữ số và kết thúc bằng mã vật tư.
 */
export function isAutoLot(rec: {
  lot?: string | null;
  sapCode?: string | null;
}): boolean {
  const lot = toText(rec.lot);
  const sap = toText(rec.sapCode);
  return (
    !!sap &&
    lot.length > 6 + sap.length &&
    /^\d{6}/.test(lot) &&
    lot.endsWith(sap)
  );
}

export function isUnknownLabel(rec: MetaHolder): boolean {
  return readUnknownMeta(rec) !== null;
}

/**
 * Chưa được gửi (SAP / PanaCIM) qua luồng gửi thường: tem vật tư không xác định chưa có lot.
 * Khai báo không tự gửi PanaCIM — gửi bằng nút "Gửi PanaCIM" ở danh sách vật tư không xác định.
 */
export function isHeldFromSend(
  _target: "PanaCIM" | "SAP",
  rec: MetaHolder & { lot?: string | null },
): boolean {
  return Boolean(readUnknownMeta(rec)) && !toText(rec.lot);
}

/**
 * Còn chờ xử lý: thiếu lot, tem đại diện có tem bị khuất còn SL (chờ quét bù),
 * hoặc tem mới (không tem) chưa in.
 */
export function isUnknownPending(
  rec: MetaHolder & { lot?: string | null; initialQuantity?: number | null },
): boolean {
  const meta = readUnknownMeta(rec);
  if (!meta) {
    return false;
  }
  if (!toText(rec.lot)) {
    return true;
  }
  return meta.source === "HIDDEN"
    ? Number(rec.initialQuantity ?? 0) > 0
    : !meta.printed;
}

// ==================== Số lượng & phân bổ PO ====================

/** 1 dòng khai báo: SL/thùng × số thùng */
export interface QtyLine {
  qtyPerBox: number;
  boxes: number;
}

export function sumQtyLines(lines: QtyLine[]): { qty: number; boxes: number } {
  return lines.reduce(
    (s, l) => {
      const per = Math.max(0, Math.floor(Number(l.qtyPerBox) || 0));
      const n = Math.max(0, Math.floor(Number(l.boxes) || 0));
      return { qty: s.qty + per * n, boxes: s.boxes + n };
    },
    { qty: 0, boxes: 0 },
  );
}

/** Mô tả quy cách, vd "8 × 1.200 + 1 × 400" */
export function describeQtyLines(lines: QtyLine[]): string {
  return lines
    .filter((l) => l.qtyPerBox > 0 && l.boxes > 0)
    .map((l) => `${l.boxes} × ${l.qtyPerBox.toLocaleString("vi-VN")}`)
    .join(" + ");
}

/** Dòng PO cùng vật tư trong đơn */
export interface UnknownPoLine {
  id: number;
  poCode: string;
  /** SL theo PO (0 = không giới hạn) */
  orderQty: number;
  receivedQty: number;
}

/**
 * Thứ tự trừ đuổi: mã PO nhỏ trước (VD 44xx trước 45xx, so như số), cùng PO thì dòng thêm
 * vào đơn trước (id nhỏ hơn) trước.
 */
export function comparePoOrder(
  a: { id: number; poCode?: string | null },
  b: { id: number; poCode?: string | null },
): number {
  const byPo = toText(a.poCode).localeCompare(toText(b.poCode), undefined, {
    numeric: true,
  });
  return byPo || a.id - b.id;
}

/** 1 tem sẽ tạo sau phân bổ */
export interface AllocatedLabel {
  /** sapPor1Id; null = vào Hàng chờ vật tư */
  lineId: number | null;
  poCode: string;
  quantity: number;
  boxes: number;
  queueReason: QueueReason | null;
  /** Thuộc "thùng chia PO" thứ mấy (1-based, theo thứ tự khai báo); null = thùng nguyên */
  splitBox: number | null;
}

/**
 * Thùng chia PO: vật tư có ở nhiều PO trong đơn, PO trước chỉ còn thiếu 1 phần thùng →
 * thùng chia cho PO trước (phần đầu, người dùng sửa được) và phần còn lại trừ tiếp sang PO sau.
 */
export interface SplitBox {
  /** Thứ tự thùng (1-based) */
  box: number;
  quantity: number;
  /** PO nhận phần đầu */
  firstPoCode: string;
  /** SL phần đầu (đã áp sửa tay) */
  first: number;
  /** Tối đa phần đầu nhận được = min(SL thùng, PO còn thiếu) */
  maxFirst: number;
  /** Phần còn lại đi đâu (PO sau / Hàng chờ) */
  rest: Array<{ poCode: string; quantity: number; queued: boolean }>;
}

/**
 * Phân bổ "trừ đuổi": thùng lần lượt lấp dòng PO thêm trước (id nhỏ) cho tới khi đủ rồi sang
 * dòng sau. Dòng PO chỉ còn thiếu 1 phần thùng → thùng chia PO (mỗi phần 1 tem); `firstShare`
 * (thứ tự thùng → SL phần đầu) cho người dùng sửa cách chia. Hết chỗ mọi dòng → Hàng chờ vật tư
 * (Thừa SL; không có dòng PO → Thiếu PO). Trả về tem theo thứ tự khai báo.
 */
export function allocateDetailed(
  poLines: UnknownPoLine[],
  qtyLines: QtyLine[],
  firstShare: ReadonlyMap<number, number> = new Map(),
): { labels: AllocatedLabel[]; splits: SplitBox[] } {
  const lines = [...poLines].sort(comparePoOrder);
  const received = new Map(lines.map((l) => [l.id, l.receivedQty]));
  const remaining = (l: UnknownPoLine): number =>
    l.orderQty > 0
      ? Math.max(0, l.orderQty - (received.get(l.id) ?? 0))
      : Number.POSITIVE_INFINITY;
  const labels: AllocatedLabel[] = [];
  const splits: SplitBox[] = [];
  let seq = 0;
  for (const ql of qtyLines) {
    const qty = Math.floor(Number(ql.qtyPerBox) || 0);
    const count = Math.floor(Number(ql.boxes) || 0);
    if (qty <= 0) {
      continue;
    }
    for (let i = 0; i < count; i++) {
      seq++;
      let left = qty;
      const parts: AllocatedLabel[] = [];
      let split: SplitBox | null = null;
      for (const line of lines) {
        const room = remaining(line);
        if (left <= 0 || room <= 0) {
          continue;
        }
        let take = Math.min(room, left);
        // Dòng PO đầu tiên còn chỗ nhưng không đủ cả thùng → thùng chia PO
        if (!split && !parts.length && take < left) {
          const wanted = firstShare.get(seq);
          if (wanted !== undefined) {
            take = Math.max(0, Math.min(take, Math.floor(wanted)));
          }
          split = {
            box: seq,
            quantity: qty,
            firstPoCode: line.poCode,
            first: take,
            maxFirst: Math.min(room, qty),
            rest: [],
          };
        }
        if (take <= 0) {
          continue;
        }
        received.set(line.id, (received.get(line.id) ?? 0) + take);
        parts.push({
          lineId: line.id,
          poCode: line.poCode,
          quantity: take,
          boxes: 1,
          queueReason: null,
          splitBox: null,
        });
        left -= take;
      }
      if (left > 0) {
        parts.push({
          lineId: null,
          poCode: lines[0]?.poCode ?? "",
          quantity: left,
          boxes: 1,
          queueReason: lines.length ? "overflow" : "noPo",
          splitBox: null,
        });
      }
      if (split) {
        const s = split;
        parts.forEach((p) => (p.splitBox = s.box));
        s.rest = parts
          .filter((p, idx) => !(idx === 0 && s.first > 0))
          .map((p) => ({
            poCode: p.lineId === null ? "" : p.poCode,
            quantity: p.quantity,
            queued: p.lineId === null,
          }));
        splits.push(s);
      }
      labels.push(...parts);
    }
  }
  return { labels, splits };
}

/** Tem từng thùng sau phân bổ trừ đuổi (thùng chia PO → mỗi PO 1 tem) */
export function allocateBoxes(
  poLines: UnknownPoLine[],
  qtyLines: QtyLine[],
  firstShare?: ReadonlyMap<number, number>,
): AllocatedLabel[] {
  return allocateDetailed(poLines, qtyLines, firstShare).labels;
}

/**
 * Tem đại diện: phân bổ trừ đuổi như từng thùng rồi gom theo dòng PO thành 1 tem
 * (vật tư nằm ở nhiều PO → mỗi PO 1 tem đại diện; phần thừa → 1 tem ở Hàng chờ vật tư).
 * Số thùng = số thùng có hàng thuộc PO đó (thùng chia PO tính cho mỗi PO nó chia vào).
 */
export function allocateRepresentative(
  poLines: UnknownPoLine[],
  qtyLines: QtyLine[],
): AllocatedLabel[] {
  const groups = new Map<string, AllocatedLabel>();
  for (const box of allocateBoxes(poLines, qtyLines)) {
    const key = box.lineId === null ? "queue" : String(box.lineId);
    const g = groups.get(key);
    if (g) {
      g.quantity += box.quantity;
      g.boxes += 1;
    } else {
      groups.set(key, { ...box, splitBox: null });
    }
  }
  return [...groups.values()];
}

// ==================== Mã tem ====================

/**
 * ReelID tem mới = yyyyMMddHHmmss + STT 4 số + mã SAP (vd 20261130091500000100060863).
 * Trả về `count` mã không trùng `taken`.
 */
export function buildUnknownReelIds(
  sapCode: string,
  count: number,
  at: Date,
  taken: ReadonlySet<string>,
): string[] {
  const ts = formatSplitTimestamp(at);
  const code = toText(sapCode);
  const ids: string[] = [];
  let stt = 1;
  while (ids.length < count) {
    const id = `${ts}${String(stt).padStart(4, "0")}${code}`;
    if (!taken.has(id)) {
      ids.push(id);
    }
    stt++;
  }
  return ids;
}

/** Chia đều `total` thành `n` phần nguyên, phần dư dồn vào tem cuối */
export function splitEvenly(total: number, n: number): number[] {
  const each = Math.floor(total / n);
  const out = Array.from({ length: n }, () => each);
  out[n - 1] += total - each * n;
  return out;
}

// ==================== Trạng thái & quét bù ====================

export type UnknownTone = "amber" | "violet" | "green" | "gray";

/** Nhãn trạng thái hiển thị ở danh sách vật tư không xác định */
export function unknownStatus(
  rec: MetaHolder & { lot?: string | null; initialQuantity?: number | null },
): { label: string; tone: UnknownTone } {
  const meta = readUnknownMeta(rec);
  if (!meta) {
    return { label: "", tone: "gray" };
  }
  if (!toText(rec.lot)) {
    return { label: "Thiếu lot", tone: "amber" };
  }
  if (meta.source === "HIDDEN") {
    const scanned = meta.scanned ?? 0;
    if (Number(rec.initialQuantity ?? 0) <= 0) {
      return { label: "Đã quét xong", tone: "green" };
    }
    // Đủ số thùng khai báo mà vẫn còn SL → không quét thêm, cần đưa về 0
    return meta.kind === "REP" && meta.boxes <= 0
      ? { label: `Đủ ${scanned} thùng · còn SL`, tone: "amber" }
      : {
          label: `Chờ quét ${scanned}/${scanned + meta.boxes}`,
          tone: "violet",
        };
  }
  if (!meta.printed) {
    return { label: "Chưa in", tone: "gray" };
  }
  return meta.kind === "REP"
    ? { label: "Tem đại diện", tone: "gray" }
    : { label: "Đủ thông tin", tone: "green" };
}

/** Thùng quét được khi quét bù (đã tách từ QR NCC) */
export interface RescanBox {
  reelId: string;
  partNumber: string;
  sapCode: string;
  quantity: number;
}

/**
 * Kiểm tra 1 thùng quét bù vào tem đại diện. Trả về lỗi (rỗng = nhận được):
 * thiếu ReelID / SL, mã đã dùng, sai vật tư (part / mã SAP không khớp), vượt SL còn lại.
 */
/**
 * Tem đại diện "có tem, chưa quét" còn nhận thùng quét bù: còn SL và chưa quét đủ số thùng
 * đã khai báo (đủ thùng thì thùng quét được đi luồng thường).
 */
export function canTakeRescanBox(
  rec: MetaHolder & { initialQuantity?: number | null },
): boolean {
  const meta = readUnknownMeta(rec);
  return (
    meta?.kind === "REP" &&
    meta.source === "HIDDEN" &&
    meta.boxes > 0 &&
    Number(rec.initialQuantity ?? 0) > 0
  );
}

export function checkRescanBox(
  rep: {
    sapCode: string;
    partNumbers: string[];
    remaining: number;
    /** Số thùng khai báo còn chờ quét (bỏ trống = không xét) */
    boxesLeft?: number;
  },
  box: RescanBox,
  takenReelIds: ReadonlySet<string>,
): string {
  if (!box.reelId) {
    return "Không tách được ReelID từ mã vừa quét.";
  }
  if (takenReelIds.has(box.reelId)) {
    return `Mã ${box.reelId} đã dùng — không nhận.`;
  }
  const norm = (v: string): string => v.trim().toLowerCase();
  const accepted = new Set(
    [rep.sapCode, ...rep.partNumbers].map(norm).filter(Boolean),
  );
  const codes = [box.partNumber, box.sapCode].map(norm).filter(Boolean);
  if (!codes.some((c) => accepted.has(c))) {
    return `Sai vật tư (${box.partNumber || box.sapCode || "—"}) — không nhận.`;
  }
  if (!(box.quantity > 0)) {
    return "Không đọc được SL trên tem.";
  }
  if (rep.boxesLeft !== undefined && rep.boxesLeft <= 0) {
    return "Tem đại diện đã quét đủ số thùng khai báo — không nhận thêm.";
  }
  if (box.quantity > rep.remaining) {
    return `SL thùng ${box.quantity.toLocaleString("vi-VN")} lớn hơn phần còn lại của tem đại diện (${rep.remaining.toLocaleString("vi-VN")}).`;
  }
  return "";
}

/**
 * Vật tư phát sinh: vật tư thêm vào phiếu lúc đang xuất. Bảng dòng vật tư ở BE không có cột đánh dấu
 * → ghi mã vào jrnlMemo của phiếu: "Vật tư phát sinh: 00012345, 00067890" (giữ nguyên nội dung có sẵn).
 */
export const EXTRA_MATERIAL_NOTE = "Vật tư phát sinh";

/** Độ dài tối đa cột jrnl_memo ở BE */
export const JRNL_MEMO_MAX = 255;

const EXTRA_PATTERN = new RegExp(`${EXTRA_MATERIAL_NOTE}: ([^|]*)`);

/** Mã các vật tư phát sinh của phiếu */
export function extraCodesOf(memo: string | null | undefined): string[] {
  return (EXTRA_PATTERN.exec(memo ?? "")?.[1] ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

/** Ghi lại danh sách mã phát sinh vào jrnlMemo; hết mã → bỏ phần phát sinh ("" = xoá ở BE) */
export function withExtraCodes(
  memo: string | null | undefined,
  codes: string[],
): string {
  const other = (memo ?? "")
    .replace(EXTRA_PATTERN, "")
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);
  return [
    ...other,
    ...(codes.length ? [`${EXTRA_MATERIAL_NOTE}: ${codes.join(", ")}`] : []),
  ].join(" | ");
}

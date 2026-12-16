/**
 * Lỗi kỹ thuật từ máy chủ (Jackson / Spring / Java exception) → câu tiếng Việt người dùng hiểu được.
 * Thông báo bình thường (không có dấu hiệu kỹ thuật) giữ nguyên.
 */
export function friendlyServerMessage(raw: string): string {
  const msg = raw.trim();
  const field = /Unrecognized field "([^"]+)"/.exec(msg)?.[1];
  if (field) {
    return `Máy chủ chưa được cập nhật để nhận dữ liệu "${field}" nên thao tác chưa được lưu. Vui lòng báo quản trị hệ thống.`;
  }
  if (
    /JSON parse error|Cannot deserialize|HttpMessageNotReadable|not marked as ignorable/i.test(
      msg,
    )
  ) {
    return "Dữ liệu gửi lên không đúng định dạng máy chủ yêu cầu nên thao tác chưa được lưu. Vui lòng báo quản trị hệ thống.";
  }
  if (
    /Exception\b|com\.mycompany\.|org\.springframework\.|org\.hibernate\.|java\.lang\./.test(
      msg,
    )
  ) {
    return "Máy chủ gặp lỗi khi xử lý yêu cầu nên thao tác chưa được lưu. Vui lòng thử lại hoặc báo quản trị hệ thống.";
  }
  return msg;
}

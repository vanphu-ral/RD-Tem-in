import { friendlyServerMessage } from "./friendly-error.util";

describe("friendlyServerMessage", () => {
  it("trường lạ của Jackson → báo máy chủ chưa cập nhật, nêu tên trường", () => {
    const raw =
      'JSON parse error: Unrecognized field "actualEntryDate" (class com.mycompany.myapp.service.dto.DeliveryNotificationDTO), not marked as ignorable';
    const msg = friendlyServerMessage(raw);
    expect(msg).toContain('"actualEntryDate"');
    expect(msg).not.toContain("com.mycompany");
  });

  it("lỗi parse JSON khác → câu chung về định dạng dữ liệu", () => {
    expect(
      friendlyServerMessage(
        "JSON parse error: Cannot deserialize value of type `java.time.Instant`",
      ),
    ).toContain("không đúng định dạng");
  });

  it("Java exception → câu chung lỗi máy chủ", () => {
    expect(
      friendlyServerMessage(
        "java.lang.NullPointerException at com.mycompany.myapp.X",
      ),
    ).toContain("Máy chủ gặp lỗi");
  });

  it("thông báo bình thường giữ nguyên", () => {
    expect(friendlyServerMessage(" Không tìm thấy đơn. ")).toBe(
      "Không tìm thấy đơn.",
    );
  });
});

import {
  allocateBoxes,
  allocateDetailed,
  allocateRepresentative,
  buildUnknownReelIds,
  buildAutoLot,
  canTakeRescanBox,
  checkRescanBox,
  isAutoLot,
  isHeldFromSend,
  isUnknownPending,
  readUnknownMeta,
  splitEvenly,
  sumQtyLines,
  unknownStatus,
  UnknownMeta,
  writeUnknownMeta,
} from "./unknown-material.util";

describe("unknown-material.util", () => {
  describe("meta", () => {
    const meta: UnknownMeta = {
      kind: "REP",
      source: "HIDDEN",
      boxes: 9,
      scanned: 0,
      printed: false,
      note: "Tem bị khuất",
    };

    it("ghi rồi đọc lại đúng", () => {
      expect(
        readUnknownMeta({ vendorAdditionalData: writeUnknownMeta(meta) }),
      ).toEqual(meta);
    });

    it("bản ghi thường / dữ liệu lạ → null", () => {
      expect(readUnknownMeta({ vendorAdditionalData: null })).toBeNull();
      expect(readUnknownMeta({ vendorAdditionalData: "abc" })).toBeNull();
      expect(readUnknownMeta({ vendorAdditionalData: '{"vtkx":' })).toBeNull();
    });

    it("chặn gửi: thiếu lot chặn cả 2; có tem bị khuất chỉ chặn PanaCIM", () => {
      const hidden = { vendorAdditionalData: writeUnknownMeta(meta) };
      const noLabel = {
        vendorAdditionalData: writeUnknownMeta({ ...meta, source: "NO_LABEL" }),
      };
      expect(isHeldFromSend("SAP", { ...noLabel, lot: "" })).toBe(true);
      expect(isHeldFromSend("PanaCIM", { ...noLabel, lot: "L1" })).toBe(false);
      expect(isHeldFromSend("SAP", { ...hidden, lot: "L1" })).toBe(false);
      expect(isHeldFromSend("PanaCIM", { ...hidden, lot: "L1" })).toBe(false);
      expect(isHeldFromSend("PanaCIM", { lot: "" })).toBe(false);
    });

    it("chờ xử lý: thiếu lot / tem khuất còn SL / không tem chưa in", () => {
      const hidden = writeUnknownMeta(meta);
      const printed = writeUnknownMeta({
        ...meta,
        source: "NO_LABEL",
        printed: true,
      });
      const p = (
        vendorAdditionalData: string,
        lot: string,
        qty: number,
      ): boolean =>
        isUnknownPending({ vendorAdditionalData, lot, initialQuantity: qty });
      expect(p(printed, "", 100)).toBe(true);
      expect(p(printed, "L1", 100)).toBe(false);
      expect(p(hidden, "L1", 100)).toBe(true);
      expect(p(hidden, "L1", 0)).toBe(false);
      expect(isUnknownPending({ lot: "" })).toBe(false);
    });
  });

  it("cộng SL theo dòng", () => {
    expect(
      sumQtyLines([
        { qtyPerBox: 1200, boxes: 8 },
        { qtyPerBox: 400, boxes: 1 },
      ]),
    ).toEqual({ qty: 10000, boxes: 9 });
  });

  describe("phân bổ PO", () => {
    // PO cũ (id nhỏ) còn 2.400, PO mới còn 3.600
    const lines = [
      { id: 20, poCode: "PO2", orderQty: 6000, receivedQty: 2400 },
      { id: 10, poCode: "PO1", orderQty: 5000, receivedQty: 2600 },
    ];

    it("lấp PO cũ trước, phần còn lại sang PO sau, thừa vào hàng chờ", () => {
      const res = allocateBoxes(lines, [{ qtyPerBox: 1200, boxes: 6 }]);
      expect(res.map((r) => r.poCode)).toEqual([
        "PO1",
        "PO1",
        "PO2",
        "PO2",
        "PO2",
        "PO1",
      ]);
      expect(res.slice(0, 5).every((r) => r.queueReason === null)).toBe(true);
      expect(res[5]).toMatchObject({ lineId: null, queueReason: "overflow" });
    });

    it("PO chỉ còn 1 phần thùng → thùng chia PO, phần dư vào hàng chờ", () => {
      const res = allocateBoxes(
        [{ id: 1, poCode: "PO1", orderQty: 1000, receivedQty: 0 }],
        [{ qtyPerBox: 1200, boxes: 1 }],
      );
      expect(res).toMatchObject([
        { lineId: 1, quantity: 1000, splitBox: 1 },
        { lineId: null, quantity: 200, queueReason: "overflow", splitBox: 1 },
      ]);
    });

    it("mã PO nhỏ lấp trước dù dòng thêm vào đơn sau", () => {
      const res = allocateBoxes(
        [
          { id: 1, poCode: "4500012", orderQty: 1000, receivedQty: 0 },
          { id: 2, poCode: "4400098", orderQty: 1000, receivedQty: 0 },
        ],
        [{ qtyPerBox: 500, boxes: 2 }],
      );
      expect(res.map((r) => r.poCode)).toEqual(["4400098", "4400098"]);
    });

    describe("trừ đuổi qua nhiều PO", () => {
      // PO1 thiếu 300, PO2 thiếu 500, PO3 thiếu 1.000; khai 5 thùng × 200
      const po3 = [
        { id: 1, poCode: "PO1", orderQty: 300, receivedQty: 0 },
        { id: 2, poCode: "PO2", orderQty: 500, receivedQty: 0 },
        { id: 3, poCode: "PO3", orderQty: 1000, receivedQty: 0 },
      ];
      const qty = [{ qtyPerBox: 200, boxes: 5 }];
      const sumBy = (labels: { poCode: string; quantity: number }[]) =>
        labels.reduce<Record<string, number>>((m, l) => {
          m[l.poCode] = (m[l.poCode] ?? 0) + l.quantity;
          return m;
        }, {});

      it("lấp đủ PO cũ, thùng giữa 2 PO chia đôi", () => {
        const { labels, splits } = allocateDetailed(po3, qty);
        expect(sumBy(labels)).toEqual({ PO1: 300, PO2: 500, PO3: 200 });
        expect(splits).toEqual([
          {
            box: 2,
            quantity: 200,
            firstPoCode: "PO1",
            first: 100,
            maxFirst: 100,
            rest: [{ poCode: "PO2", quantity: 100, queued: false }],
          },
        ]);
        expect(labels.filter((l) => l.splitBox === 2)).toHaveLength(2);
      });

      it("người dùng sửa phần đầu thùng chia PO → phần còn lại trừ tiếp", () => {
        const { labels, splits } = allocateDetailed(
          po3,
          qty,
          new Map([[2, 0]]),
        );
        // Thùng 2 cả vào PO2; PO1 còn thiếu 100 → thùng 3 lại chia PO
        expect(splits.map((s) => [s.box, s.first])).toEqual([
          [2, 0],
          [3, 100],
        ]);
        expect(sumBy(labels)).toEqual({ PO1: 300, PO2: 500, PO3: 200 });
      });

      it("tem đại diện: mỗi PO 1 tem theo SL trừ đuổi", () => {
        const res = allocateRepresentative(po3, qty);
        expect(res.map((r) => [r.poCode, r.quantity, r.boxes])).toEqual([
          ["PO1", 300, 2],
          ["PO2", 500, 3],
          ["PO3", 200, 1],
        ]);
      });
    });

    it("SL theo PO = 0 coi như không giới hạn", () => {
      const res = allocateBoxes(
        [{ id: 1, poCode: "PO1", orderQty: 0, receivedQty: 99 }],
        [{ qtyPerBox: 500, boxes: 3 }],
      );
      expect(res.every((r) => r.lineId === 1)).toBe(true);
    });

    it("tem đại diện: mỗi PO 1 tem, thừa thành 1 tem hàng chờ", () => {
      const res = allocateRepresentative(lines, [
        { qtyPerBox: 1200, boxes: 6 },
      ]);
      expect(res).toEqual([
        {
          lineId: 10,
          poCode: "PO1",
          quantity: 2400,
          boxes: 2,
          queueReason: null,
          splitBox: null,
        },
        {
          lineId: 20,
          poCode: "PO2",
          quantity: 3600,
          boxes: 3,
          queueReason: null,
          splitBox: null,
        },
        {
          lineId: null,
          poCode: "PO1",
          quantity: 1200,
          boxes: 1,
          queueReason: "overflow",
          splitBox: null,
        },
      ]);
    });
  });

  it("sinh ReelID không trùng", () => {
    const at = new Date(2026, 10, 30, 9, 15, 0);
    const ids = buildUnknownReelIds(
      "00060863",
      2,
      at,
      new Set(["20261130091500000100060863"]),
    );
    expect(ids).toEqual([
      "20261130091500000200060863",
      "20261130091500000300060863",
    ]);
  });

  it("chia đều SL, dư dồn tem cuối", () => {
    expect(splitEvenly(1000, 3)).toEqual([333, 333, 334]);
    expect(splitEvenly(1200, 2)).toEqual([600, 600]);
  });

  it("nhãn trạng thái", () => {
    const rep = writeUnknownMeta({
      kind: "REP",
      source: "HIDDEN",
      boxes: 5,
      scanned: 4,
      printed: true,
      note: "",
    });
    expect(
      unknownStatus({
        vendorAdditionalData: rep,
        lot: "L",
        initialQuantity: 6000,
      }).label,
    ).toBe("Chờ quét 4/9");
    expect(
      unknownStatus({ vendorAdditionalData: rep, lot: "", initialQuantity: 1 })
        .label,
    ).toBe("Thiếu lot");
    const full = writeUnknownMeta({
      kind: "REP",
      source: "HIDDEN",
      boxes: 0,
      scanned: 5,
      printed: true,
      note: "",
    });
    expect(
      unknownStatus({
        vendorAdditionalData: full,
        lot: "L",
        initialQuantity: 20,
      }).label,
    ).toBe("Đủ 5 thùng · còn SL");
  });

  it("tem đại diện đủ số thùng khai báo → không nhận thêm thùng", () => {
    const meta = (boxes: number): string =>
      writeUnknownMeta({
        kind: "REP",
        source: "HIDDEN",
        boxes,
        scanned: 1,
        printed: true,
        note: "",
      });
    expect(
      canTakeRescanBox({ vendorAdditionalData: meta(2), initialQuantity: 300 }),
    ).toBe(true);
    expect(
      canTakeRescanBox({ vendorAdditionalData: meta(0), initialQuantity: 20 }),
    ).toBe(false);
    expect(
      canTakeRescanBox({ vendorAdditionalData: meta(2), initialQuantity: 0 }),
    ).toBe(false);
  });

  it("lot tự sinh: tháng + mã vật tư + đuôi TBGH", () => {
    const lot = buildAutoLot("00012465", "IPR1226/0249", new Date(2026, 11, 7));
    expect(lot).toBe("202612024900012465");
    expect(isAutoLot({ lot, sapCode: "00012465" })).toBe(true);
    // Dạng cũ yyyyMMdd + mã vật tư vẫn nhận là lot tự sinh
    expect(isAutoLot({ lot: "2026120700012465", sapCode: "00012465" })).toBe(
      true,
    );
    expect(isAutoLot({ lot: "LOT-A1", sapCode: "00012465" })).toBe(false);
    expect(isAutoLot({ lot, sapCode: "00099999" })).toBe(false);
  });

  describe("kiểm tra thùng quét bù", () => {
    const rep = {
      sapCode: "00094712",
      partNumbers: ["PCB-AT04"],
      remaining: 6000,
    };
    const box = {
      reelId: "R1",
      partNumber: "PCB-AT04",
      sapCode: "",
      quantity: 1200,
    };
    it("đúng vật tư, đủ SL → nhận", () => {
      expect(checkRescanBox(rep, box, new Set())).toBe("");
    });
    it("mã đã dùng / sai vật tư / vượt SL → lỗi", () => {
      expect(checkRescanBox(rep, box, new Set(["R1"]))).toContain("đã dùng");
      expect(
        checkRescanBox(rep, { ...box, partNumber: "00071852" }, new Set()),
      ).toContain("Sai vật tư");
      expect(
        checkRescanBox(rep, { ...box, quantity: 7000 }, new Set()),
      ).toContain("lớn hơn");
      expect(
        checkRescanBox({ ...rep, boxesLeft: 0 }, box, new Set()),
      ).toContain("đủ số thùng");
      expect(checkRescanBox({ ...rep, boxesLeft: 1 }, box, new Set())).toBe("");
    });
  });
});

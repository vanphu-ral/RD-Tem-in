/**
 * Xuất Excel phiếu "ĐỀ NGHỊ LĨNH VẬT TƯ" cùng bố cục bản in (transfer-request-print.util).
 * Bản xlsx (SheetJS) đang dùng không ghi được viền / in đậm / khổ giấy → tự dựng XML của sheet,
 * chỉ dùng XLSX.CFB để đóng gói zip.
 */
import * as XLSX from "xlsx";
import {
  DEFAULT_SIGNERS,
  TRANSFER_PRINT_COMPANY,
  TransferPrintBatch,
  TransferPrintDoc,
} from "./transfer-request-print.util";

/** [tiêu đề, bề rộng cột] — cùng thứ tự cột bản in */
const COLUMNS: [string, number][] = [
  ["STT", 5],
  ["Mã yêu cầu", 10],
  ["Mã hàng hóa", 12],
  ["Tên hàng", 32],
  ["Part Number", 20],
  ["Số lô", 16],
  ["Ngày SX", 12],
  ["Đvt", 7],
  ["Số lượng đề xuất", 12],
  ["Tồn kho xưởng", 17],
  ["Thực xuất", 12],
  ["Kho hàng đi", 20],
  ["Kho hàng đến", 22],
  ["Diễn giải", 22],
];
const LAST = COLUMNS.length - 1;

/** Thứ tự trong cellXfs của STYLES */
const S = {
  plain: 0,
  title: 1,
  bold: 2,
  head: 3,
  text: 4,
  center: 5,
  num: 6,
  total: 7,
  totalNum: 8,
  sign: 9,
  signName: 10,
  right: 11,
};

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const xf = (font: number, border: number, align: string, numFmt = 0): string =>
  `<xf numFmtId="${numFmt}" fontId="${font}" fillId="0" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment ${align}/></xf>`;

const side = (name: string): string =>
  `<${name} style="thin"><color auto="1"/></${name}>`;

const font = (size: number, extra = ""): string =>
  `<font>${extra}<sz val="${size}"/><name val="Arial"/></font>`;

const WRAP = 'vertical="top" wrapText="1"';
// numFmtId 4 = "#,##0.00" (cùng định dạng số bản in)
const STYLES = `${HEAD}<styleSheet xmlns="${NS}"><fonts count="4">${font(10)}${font(10, "<b/>")}${font(16, "<b/>")}${font(10, "<i/>")}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side("left")}${side("right")}${side("top")}${side("bottom")}<diagonal/></border><border><left/><right/><top/>${side("bottom")}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">${[
  xf(0, 0, 'vertical="top"'),
  xf(2, 2, 'horizontal="center" vertical="center"'),
  xf(1, 2, 'vertical="center"'),
  xf(1, 1, 'horizontal="center" vertical="center" wrapText="1"'),
  xf(0, 1, WRAP),
  xf(0, 1, `horizontal="center" ${WRAP}`),
  xf(0, 1, 'horizontal="right" vertical="top"', 4),
  xf(1, 2, 'vertical="center"'),
  xf(1, 2, 'horizontal="right" vertical="center"', 4),
  xf(0, 0, 'horizontal="center"'),
  xf(3, 0, 'horizontal="center"'),
  xf(0, 2, 'horizontal="right" vertical="center"'),
].join("")}</cellXfs></styleSheet>`;

const esc = (v: string): string =>
  v
    // Ký tự điều khiển (có thể lẫn trong dữ liệu scan) làm hỏng file XML
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

type Value = string | number | null | undefined;

function sheetXml(d: TransferPrintDoc): string {
  const rows: string[] = [];
  const merges: string[] = [];
  const addr = (r: number, c: number): string =>
    XLSX.utils.encode_cell({ r, c });
  const merge = (r1: number, c1: number, r2: number, c2: number): void => {
    if (r1 !== r2 || c1 !== c2) {
      merges.push(`<mergeCell ref="${addr(r1, c1)}:${addr(r2, c2)}"/>`);
    }
  };
  /** Thêm 1 dòng; ô [giá trị, kiểu]; trả về số thứ tự dòng (từ 0) */
  const add = (cells: [Value, number][], height?: number): number => {
    const r = rows.length;
    const xml = cells
      .map(([v, s], c) => {
        const at = `r="${addr(r, c)}" s="${s}"`;
        if (typeof v === "number") {
          return `<c ${at}><v>${v}</v></c>`;
        }
        return v
          ? `<c ${at} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
          : `<c ${at}/>`;
      })
      .join("");
    const ht = height ? ` ht="${height}" customHeight="1"` : "";
    rows.push(`<row r="${r + 1}"${ht}>${xml}</row>`);
    return r;
  };
  /** Dòng cùng kiểu, chỉ vài ô có giá trị */
  const line = (
    style: number,
    values: Record<number, [Value, number]>,
  ): [Value, number][] =>
    COLUMNS.map((_, c): [Value, number] => values[c] ?? [null, style]);

  merge(
    add(line(S.title, { 0: ["ĐỀ NGHỊ LĨNH VẬT TƯ", S.title] }), 28),
    0,
    0,
    LAST,
  );
  const meta = add(
    line(S.bold, {
      0: [TRANSFER_PRINT_COMPANY, S.bold],
      10: [`Ngày giao hàng: ${d.deliveryDate}`, S.right],
    }),
    20,
  );
  merge(meta, 0, meta, 9);
  merge(meta, 10, meta, LAST);
  add([]);
  const head = add(
    COLUMNS.map(([title]): [Value, number] => [title, S.head]),
    30,
  );

  d.lines.forEach((l, i) => {
    const batches: TransferPrintBatch[] = l.batches.length
      ? l.batches
      : [{ lot: "", mfgDate: "", qty: l.issuedQty }];
    const first = rows.length;
    batches.forEach((b, k) => {
      // Ô gộp dọc: chỉ dòng lô đầu có giá trị
      const v = (value: Value): Value => (k === 0 ? value : null);
      add([
        [v(String(i + 1)), S.center],
        [v(l.requestCode), S.center],
        [v(l.itemCode), S.center],
        [v(l.itemName), S.text],
        [v(l.partNumber), S.center],
        [b.lot, S.center],
        [b.mfgDate, S.center],
        [v(l.uom), S.center],
        [v(l.requestedQty), S.num],
        [v(l.stockQty), S.num],
        [b.qty, S.num],
        [v(l.fromLabel), S.text],
        [v(l.toLabel), S.text],
        [v(l.note), S.text],
      ]);
    });
    COLUMNS.forEach((_, c) => {
      if (![5, 6, 10].includes(c)) {
        merge(first, c, rows.length - 1, c);
      }
    });
  });

  add([]);
  const requested = d.lines.reduce((s, l) => s + l.requestedQty, 0);
  const issued = d.lines.reduce((s, l) => s + l.issuedQty, 0);
  // Tổng nằm dưới đúng cột Số lượng đề xuất / Thực xuất
  const total = add(
    line(S.plain, {
      6: ["Tổng SL đề nghị:", S.total],
      7: [null, S.total],
      8: [requested, S.totalNum],
      9: ["Tổng thực xuất:", S.total],
      10: [issued, S.totalNum],
    }),
  );
  merge(total, 6, total, 7);
  add([]);

  // Ô ký chia đều các cột
  const signers = d.signers?.length ? d.signers : DEFAULT_SIGNERS;
  const from = (n: number): number =>
    Math.round((n * COLUMNS.length) / signers.length);
  const signRow = (pick: (n: number) => Value, style: number): void => {
    const r = add(
      line(
        style,
        Object.fromEntries(
          signers.map((_, n): [number, [Value, number]] => [
            from(n),
            [pick(n), style],
          ]),
        ),
      ),
    );
    signers.forEach((_, n) => merge(r, from(n), r, from(n + 1) - 1));
  };
  signRow((n) => signers[n].title, S.sign);
  add([], 60);
  signRow((n) => signers[n].name, S.signName);

  const cols = COLUMNS.map(
    ([, w], c) =>
      `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`,
  ).join("");
  return `${HEAD}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${head + 1}" topLeftCell="A${head + 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${rows.join("")}</sheetData><mergeCells count="${merges.length}">${merges.join("")}</mergeCells><pageMargins left="0.4" right="0.4" top="0.45" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;RPage &amp;P of &amp;N</oddFooter></headerFooter></worksheet>`;
}

export function buildTransferRequestXlsx(doc: TransferPrintDoc): Uint8Array {
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const files: Record<string, string> = {
    "/[Content_Types].xml": `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    "/_rels/.rels": `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    // Print_Titles: dòng tiêu đề bảng lặp lại ở mỗi trang in
    "/xl/workbook.xml": `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="De nghi linh" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'De nghi linh'!$4:$4</definedName></definedNames></workbook>`,
    "/xl/_rels/workbook.xml.rels": `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    "/xl/styles.xml": STYLES,
    "/xl/worksheets/sheet1.xml": sheetXml(doc),
  };
  const zip = XLSX.CFB.utils.cfb_new({ fileType: "zip" } as never);
  const encoder = new TextEncoder();
  Object.entries(files).forEach(([path, xml]) => {
    XLSX.CFB.utils.cfb_add(zip, path, encoder.encode(xml));
  });
  const out = XLSX.CFB.write(zip, {
    fileType: "zip",
    type: "array",
  } as never) as unknown as ArrayLike<number>;
  return new Uint8Array(out);
}

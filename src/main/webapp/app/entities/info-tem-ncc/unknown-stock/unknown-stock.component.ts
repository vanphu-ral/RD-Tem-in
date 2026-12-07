import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../services/info-tem-ncc.service";
import { boxLocation } from "../shared/box-location.util";
import { readUnknownMeta } from "../shared/unknown-material.util";

type GroupBy = "location" | "material" | "pallet";
type Category = "Thiếu lot" | "Chờ quét" | "Tem đại diện" | "Chưa in";

interface StockRow {
  location: string;
  pallet: string;
  sapCode: string;
  materialName: string;
  /** Đơn giao hàng (id → mã TBGH) */
  orders: Map<number, string>;
  category: Category;
  qty: number;
  boxes: number;
}

const ACTION: Record<Category, string> = {
  "Thiếu lot": "Bổ sung lot",
  "Chờ quét": "Quét bù",
  "Tem đại diện": "Tách",
  "Chưa in": "In tem",
};

/**
 * Thống kê vật tư không xác định trên toàn kho (mọi đơn) theo vị trí / vật tư / pallet —
 * hỗ trợ kiểm hàng; bấm thao tác → mở chi tiết nhập tem NCC của đơn, tự bật danh sách.
 */
@Component({
  selector: "jhi-unknown-stock",
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatIconModule],
  templateUrl: "./unknown-stock.component.html",
  styleUrls: ["./unknown-stock.component.scss"],
})
export class UnknownStockComponent implements OnInit {
  groupBy: GroupBy = "location";
  search = "";
  isLoading = false;
  readonly action = ACTION;

  /** Dòng chi tiết: vị trí × pallet × vật tư × đơn × loại */
  private detail: StockRow[] = [];

  constructor(
    private infoTemNccService: InfoTemNccService,
    private notificationService: NotificationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  get rows(): StockRow[] {
    const q = this.search.trim().toLowerCase();
    const filtered = q
      ? this.detail.filter((r) =>
          [
            r.location,
            r.pallet,
            r.sapCode,
            r.materialName,
            r.category,
            ...r.orders.values(),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : this.detail;
    if (this.groupBy === "location") {
      return filtered;
    }
    const keyOf = (r: StockRow): string =>
      `${this.groupBy === "material" ? r.sapCode : r.pallet}|${r.category}`;
    const byKey = new Map<string, StockRow>();
    for (const r of filtered) {
      const key = keyOf(r);
      const g = byKey.get(key);
      if (!g) {
        byKey.set(key, { ...r, orders: new Map(r.orders) });
        continue;
      }
      g.location = this.joinDistinct(g.location, r.location);
      g.pallet = this.joinDistinct(g.pallet, r.pallet);
      g.sapCode = this.joinDistinct(g.sapCode, r.sapCode);
      g.materialName = this.joinDistinct(g.materialName, r.materialName);
      r.orders.forEach((code, id) => g.orders.set(id, code));
      g.qty += r.qty;
      g.boxes += r.boxes;
    }
    return [...byKey.values()].sort((a, b) =>
      (this.groupBy === "material" ? a.sapCode : a.pallet).localeCompare(
        this.groupBy === "material" ? b.sapCode : b.pallet,
      ),
    );
  }

  get totalQty(): number {
    return this.detail.reduce((s, r) => s + r.qty, 0);
  }

  get totalBoxes(): number {
    return this.detail.reduce((s, r) => s + r.boxes, 0);
  }

  orderCodes(r: StockRow): string {
    return [...r.orders.values()].join(", ");
  }

  /** Thao tác chỉ khi dòng thuộc đúng 1 đơn */
  orderId(r: StockRow): number | null {
    return r.orders.size === 1 ? [...r.orders.keys()][0] : null;
  }

  onOpen(r: StockRow): void {
    const id = this.orderId(r);
    if (id !== null) {
      this.router.navigate(["/info-tem-ncc/add-info-tem-ncc", id], {
        queryParams: { unknown: 1 },
      });
    }
  }

  trackRow(i: number): number {
    return i;
  }

  load(): void {
    this.isLoading = true;
    this.infoTemNccService.getUnknownVendorLabelInfos().subscribe({
      next: (labels) => {
        this.isLoading = false;
        this.detail = this.buildDetail(labels);
      },
      error: () => {
        this.isLoading = false;
        this.detail = [];
        this.notificationService.error(
          "Không tải được thống kê vật tư không xác định.",
        );
      },
    });
  }

  // ==================== Private ====================

  private buildDetail(labels: VendorLabelInfoDto[]): StockRow[] {
    const byKey = new Map<string, StockRow>();
    for (const b of labels) {
      const category = this.categoryOf(b);
      if (!category) {
        continue;
      }
      const meta = readUnknownMeta(b)!;
      const orderId = b.deliveryNotificationId ?? b.deliveryNotification?.id;
      const row: StockRow = {
        location: boxLocation(b) || "—",
        pallet: toText(b.serialPallet) || "—",
        sapCode: toText(b.sapCode),
        materialName: toText(b.spMaterialName),
        orders: new Map(
          orderId
            ? [
                [
                  orderId,
                  toText(b.deliveryNotification?.deliveryNotificationCode) ||
                    `#${orderId}`,
                ],
              ]
            : [],
        ),
        category,
        qty: Number(b.initialQuantity ?? 0),
        boxes: meta.kind === "REP" ? Math.max(1, meta.boxes) : 1,
      };
      const key = [
        row.location,
        row.pallet,
        row.sapCode,
        orderId ?? "",
        category,
      ].join("|");
      const g = byKey.get(key);
      if (g) {
        g.qty += row.qty;
        g.boxes += row.boxes;
      } else {
        byKey.set(key, row);
      }
    }
    return [...byKey.values()].sort(
      (a, b) =>
        a.location.localeCompare(b.location) ||
        a.pallet.localeCompare(b.pallet) ||
        a.sapCode.localeCompare(b.sapCode),
    );
  }

  /** Loại cần xử lý; null = tem đã đủ thông tin (không còn là "chưa xác định") */
  private categoryOf(b: VendorLabelInfoDto): Category | null {
    const meta = readUnknownMeta(b);
    if (!meta || Number(b.initialQuantity ?? 0) <= 0) {
      return null;
    }
    if (!toText(b.lot)) {
      return "Thiếu lot";
    }
    if (meta.source === "HIDDEN") {
      return "Chờ quét";
    }
    if (meta.kind === "REP") {
      return "Tem đại diện";
    }
    return meta.printed ? null : "Chưa in";
  }

  private joinDistinct(a: string, b: string): string {
    const parts = new Set(
      [...a.split(", "), ...b.split(", ")].filter((x) => x && x !== "—"),
    );
    return [...parts].join(", ") || "—";
  }
}

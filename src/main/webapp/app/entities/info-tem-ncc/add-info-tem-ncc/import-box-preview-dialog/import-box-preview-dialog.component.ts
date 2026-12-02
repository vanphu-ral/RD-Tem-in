import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";

/** new: sẽ thêm · existing: đã có trong đơn · duplicate: trùng trong file · error: không lưu được */
export type ImportBoxStatus = "new" | "existing" | "duplicate" | "error";

export interface ImportBoxPreviewRow {
  lineNo: number;
  /** Dòng lấy từ cột QR (tách theo kịch bản) hay từ các cột thông tin */
  source: "qr" | "columns";
  reelId: string;
  partNumber: string;
  sapCode: string;
  quantity: number;
  lot: string;
  poCode: string;
  status: ImportBoxStatus;
  note: string;
}

export interface ImportBoxPreviewData {
  fileName: string;
  rows: ImportBoxPreviewRow[];
  /** Lỗi đọc file (dòng thiếu Ngày / STT / Part...) */
  errors: string[];
}

type Filter = "all" | ImportBoxStatus;

/**
 * Xem trước file import thùng (dialog Scan / Import): phân loại mã mới / đã có trong đơn /
 * trùng trong file / lỗi — xác nhận thì chỉ thêm các mã mới. Đóng trả true khi xác nhận.
 */
@Component({
  selector: "jhi-import-box-preview-dialog",
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: "./import-box-preview-dialog.component.html",
  styleUrls: ["./import-box-preview-dialog.component.scss"],
})
export class ImportBoxPreviewDialogComponent {
  readonly statusLabels: Record<ImportBoxStatus, string> = {
    new: "Mới",
    existing: "Đã có trong đơn",
    duplicate: "Trùng trong file",
    error: "Lỗi",
  };
  readonly filters: Filter[] = ["all", "new", "existing", "duplicate", "error"];
  filter: Filter = "all";
  readonly counts: Record<Filter, number>;

  constructor(
    private dialogRef: MatDialogRef<ImportBoxPreviewDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: ImportBoxPreviewData,
  ) {
    const count = (s: ImportBoxStatus): number =>
      data.rows.filter((r) => r.status === s).length;
    this.counts = {
      all: data.rows.length,
      new: count("new"),
      existing: count("existing"),
      duplicate: count("duplicate"),
      error: count("error"),
    };
  }

  get visibleRows(): ImportBoxPreviewRow[] {
    return this.filter === "all"
      ? this.data.rows
      : this.data.rows.filter((r) => r.status === this.filter);
  }

  filterLabel(f: Filter): string {
    return f === "all" ? "Tất cả" : this.statusLabels[f];
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  onConfirm(): void {
    this.dialogRef.close(this.counts.new > 0);
  }
}

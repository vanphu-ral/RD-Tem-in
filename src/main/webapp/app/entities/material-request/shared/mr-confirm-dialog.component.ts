import { Component, Inject, Injectable } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

export interface MrConfirmData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Nút xác nhận màu đỏ (xoá, bỏ dữ liệu) */
  danger?: boolean;
  /** Có → thêm ô nhập lý do bắt buộc (askReason) */
  reasonLabel?: string;
}

/** Popup xác nhận thay cho window.confirm */
@Component({
  selector: "jhi-mr-confirm-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  template: `
    <div class="mc">
      <div class="mc-head">
        <span class="mc-icon" [class.danger]="data.danger">
          <mat-icon>{{
            data.danger ? "warning_amber" : "help_outline"
          }}</mat-icon>
        </span>
        <h3>{{ data.title }}</h3>
      </div>
      <p class="mc-msg">{{ data.message }}</p>
      <label class="mc-reason" *ngIf="data.reasonLabel">
        <span>{{ data.reasonLabel }} <i>*</i></span>
        <textarea
          rows="3"
          maxlength="255"
          [(ngModel)]="reason"
          cdkFocusInitial
        ></textarea>
      </label>
      <div class="mc-foot">
        <button type="button" class="mr-btn" (click)="ref.close(false)">
          {{ data.cancelText || "Hủy" }}
        </button>
        <button
          type="button"
          class="mr-btn"
          [class.primary]="!data.danger"
          [class.danger-fill]="data.danger"
          [disabled]="!!data.reasonLabel && !reason.trim()"
          (click)="ref.close(data.reasonLabel ? reason.trim() : true)"
          [attr.cdkFocusInitial]="data.reasonLabel ? null : ''"
        >
          {{ data.confirmText || "Đồng ý" }}
        </button>
      </div>
    </div>
  `,
  styleUrls: ["./mr-confirm-dialog.component.scss"],
})
export class MrConfirmDialogComponent {
  reason = "";

  constructor(
    public ref: MatDialogRef<MrConfirmDialogComponent, boolean | string>,
    @Inject(MAT_DIALOG_DATA) public data: MrConfirmData,
  ) {}
}

@Injectable({ providedIn: "root" })
export class MrConfirmService {
  constructor(private dialog: MatDialog) {}

  /** true khi người dùng bấm xác nhận */
  ask(data: MrConfirmData): Observable<boolean> {
    return this.open(data).pipe(map((ok) => ok === true));
  }

  /** Như ask nhưng bắt buộc nhập lý do; trả lý do, hủy → "" */
  askReason(data: MrConfirmData & { reasonLabel: string }): Observable<string> {
    return this.open(data).pipe(map((v) => (typeof v === "string" ? v : "")));
  }

  private open(data: MrConfirmData): Observable<boolean | string | undefined> {
    return this.dialog
      .open<
        MrConfirmDialogComponent,
        MrConfirmData,
        boolean | string
      >(MrConfirmDialogComponent, { width: "420px", maxWidth: "92vw", data })
      .afterClosed();
  }
}

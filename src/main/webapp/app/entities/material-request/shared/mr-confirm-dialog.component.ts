import { Component, Inject, Injectable } from "@angular/core";
import { CommonModule } from "@angular/common";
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
}

/** Popup xác nhận thay cho window.confirm */
@Component({
  selector: "jhi-mr-confirm-dialog",
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule],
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
      <div class="mc-foot">
        <button type="button" class="mr-btn" (click)="ref.close(false)">
          {{ data.cancelText || "Hủy" }}
        </button>
        <button
          type="button"
          class="mr-btn"
          [class.primary]="!data.danger"
          [class.danger-fill]="data.danger"
          (click)="ref.close(true)"
          cdkFocusInitial
        >
          {{ data.confirmText || "Đồng ý" }}
        </button>
      </div>
    </div>
  `,
  styleUrls: ["./mr-confirm-dialog.component.scss"],
})
export class MrConfirmDialogComponent {
  constructor(
    public ref: MatDialogRef<MrConfirmDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: MrConfirmData,
  ) {}
}

@Injectable({ providedIn: "root" })
export class MrConfirmService {
  constructor(private dialog: MatDialog) {}

  /** true khi người dùng bấm xác nhận */
  ask(data: MrConfirmData): Observable<boolean> {
    return this.dialog
      .open<MrConfirmDialogComponent, MrConfirmData, boolean>(
        MrConfirmDialogComponent,
        { width: "420px", maxWidth: "92vw", data },
      )
      .afterClosed()
      .pipe(map((ok) => ok === true));
  }
}

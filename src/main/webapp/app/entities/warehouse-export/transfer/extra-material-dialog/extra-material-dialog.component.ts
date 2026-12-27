import { Component, Inject } from "@angular/core";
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
import { MaterialRequestApiService } from "app/entities/material-request/material-request-api.service";
import { FULL_DIALOG } from "app/entities/material-request/shared/full-dialog";

/** Vật tư phát sinh (ngoài đề nghị) thêm trong phiên xuất */
export interface ExtraMaterial {
  requestCode: string;
  code: string;
  name: string;
  partNumber: string;
  qty: number;
  note: string;
}

/** Thêm vật tư phát sinh: nhập mã SAP → tự lấy tên / part (SAP OITM), nhập SL */
@Component({
  selector: "jhi-extra-material-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./extra-material-dialog.component.html",
  styleUrls: ["./extra-material-dialog.component.scss"],
})
export class ExtraMaterialDialogComponent {
  m: ExtraMaterial = {
    requestCode: this.requestCodes[0] ?? "",
    code: "",
    name: "",
    partNumber: "",
    qty: 0,
    note: "",
  };
  looking = false;
  lookupError = "";
  private lastLookup = "";

  constructor(
    @Inject(MAT_DIALOG_DATA) public requestCodes: string[],
    private ref: MatDialogRef<ExtraMaterialDialogComponent, ExtraMaterial>,
    private api: MaterialRequestApiService,
  ) {}

  get valid(): boolean {
    return !!this.m.requestCode && !!this.m.code.trim() && this.m.qty > 0;
  }

  lookup(): void {
    const code = this.m.code.trim();
    if (!code || code === this.lastLookup) {
      return;
    }
    this.lastLookup = code;
    this.looking = true;
    this.lookupError = "";
    this.api.getSapOitm(code).subscribe((row) => {
      this.looking = false;
      this.m.name = row?.itemName ?? "";
      this.m.partNumber = row?.uPartNumber ?? "";
      if (!row) {
        this.lookupError = "Không tìm thấy mã trên SAP";
      }
    });
  }

  save(): void {
    if (this.valid) {
      this.ref.close({ ...this.m, code: this.m.code.trim() });
    }
  }

  close(): void {
    this.ref.close();
  }
}

export function openExtraMaterialDialog(
  dialog: MatDialog,
  requestCodes: string[],
): Observable<ExtraMaterial | undefined> {
  return dialog
    .open<ExtraMaterialDialogComponent, string[], ExtraMaterial>(
      ExtraMaterialDialogComponent,
      {
        ...FULL_DIALOG,
        data: requestCodes,
        autoFocus: false,
      },
    )
    .afterClosed();
}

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

/** Phiếu có thể thêm vật tư phát sinh */
export interface ExtraMaterialRequest {
  key: string;
  code: string;
  /** Mã vật tư đã có trong phiếu — không cho thêm trùng */
  itemCodes: string[];
}

/** Vật tư phát sinh (ngoài đề nghị) thêm vào phiếu lúc đang xuất */
export interface ExtraMaterial {
  /** key của phiếu được thêm */
  key: string;
  code: string;
  name: string;
  partNumber: string;
  uom: string;
  qty: number;
}

/** Thêm vật tư phát sinh: nhập mã SAP → tự lấy tên / part (SAP OITM), hoặc tìm theo tên rồi chọn mã */
@Component({
  selector: "jhi-extra-material-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./extra-material-dialog.component.html",
  styleUrls: ["./extra-material-dialog.component.scss"],
})
export class ExtraMaterialDialogComponent {
  m: ExtraMaterial = {
    key: this.requests[0]?.key ?? "",
    code: "",
    name: "",
    partNumber: "",
    uom: "",
    qty: 0,
  };
  looking = false;
  searching = false;
  lookupError = "";
  searchError = "";
  /** Tìm theo tên ra nhiều mã → ô Mã SAP thành ô chọn */
  matches: { itemCode: string; itemName: string }[] = [];
  /** Mã đã tra được trên SAP — khác mã đang nhập thì chưa cho thêm */
  private foundCode = "";
  private lastSearch = "";

  constructor(
    @Inject(MAT_DIALOG_DATA) public requests: ExtraMaterialRequest[],
    private ref: MatDialogRef<ExtraMaterialDialogComponent, ExtraMaterial>,
    private api: MaterialRequestApiService,
  ) {}

  /** Mã đã có trong phiếu đang chọn */
  get duplicated(): boolean {
    const code = this.m.code.trim();
    return !!this.requests
      .find((r) => r.key === this.m.key)
      ?.itemCodes.includes(code);
  }

  get valid(): boolean {
    const code = this.m.code.trim();
    return (
      !!this.m.key &&
      !!code &&
      code === this.foundCode &&
      !this.duplicated &&
      this.m.qty > 0
    );
  }

  /** Tra tên / part / ĐVT theo mã SAP */
  lookup(): void {
    const code = this.m.code.trim();
    if (!code || code === this.foundCode) {
      return;
    }
    this.looking = true;
    this.lookupError = "";
    this.api.getSapOitm(code).subscribe((row) => {
      if (this.m.code.trim() !== code) {
        return;
      }
      this.looking = false;
      this.foundCode = row ? code : "";
      this.m.partNumber = row?.uPartNumber ?? "";
      this.m.uom = row?.buyUnitMsr ?? "";
      if (row) {
        this.m.name = row.itemName ?? "";
        this.lastSearch = this.m.name.trim();
      } else {
        this.lookupError = "Không tìm thấy mã trên SAP";
      }
    });
  }

  /** Tìm mã theo tên: 1 mã → lấy luôn, nhiều mã → chọn ở ô Mã SAP */
  search(): void {
    const name = this.m.name.trim();
    if (name.length < 2 || name === this.lastSearch) {
      return;
    }
    this.lastSearch = name;
    this.clearCode();
    this.searching = true;
    this.api.searchSapOitm(name).subscribe({
      next: (list) => {
        if (this.lastSearch !== name) {
          return;
        }
        this.searching = false;
        if (!list.length) {
          this.searchError = "Không tìm thấy vật tư có tên này";
        } else if (list.length === 1) {
          this.m.code = list[0].itemCode;
          this.lookup();
        } else {
          this.matches = list;
        }
      },
      error: () => {
        this.searching = false;
        this.lastSearch = "";
        this.searchError = "Không tìm được theo tên — thử lại hoặc nhập mã SAP";
      },
    });
  }

  /** Bỏ kết quả tìm theo tên → nhập mã SAP bằng tay */
  clearCode(): void {
    this.matches = [];
    this.m.code = "";
    this.m.partNumber = "";
    this.m.uom = "";
    this.foundCode = "";
    this.looking = false;
    this.lookupError = "";
    this.searchError = "";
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
  requests: ExtraMaterialRequest[],
): Observable<ExtraMaterial | undefined> {
  return dialog
    .open<ExtraMaterialDialogComponent, ExtraMaterialRequest[], ExtraMaterial>(
      ExtraMaterialDialogComponent,
      {
        ...FULL_DIALOG,
        data: requests,
        autoFocus: false,
      },
    )
    .afterClosed();
}

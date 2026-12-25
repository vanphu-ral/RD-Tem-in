import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import { ResolvedApprover } from "app/entities/approval-scenario/approval-scenario.models";
import { MaterialRequestService } from "../material-request.service";
import { MaterialRequest, STATUS_LABEL } from "../material-request.models";

export interface MaterialRequestDetailDialogData {
  request: MaterialRequest;
  /** Chỉ màn Phê duyệt được duyệt */
  canApprove?: boolean;
  /** Phiếu chờ duyệt nhưng tài khoản không quản lý kho nhận */
  noWarehouseRight?: boolean;
}

/** Xem chi tiết đề nghị; đề nghị chờ duyệt thì duyệt / từ chối ngay tại đây */
@Component({
  selector: "jhi-material-request-detail-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-detail-dialog.component.html",
  styleUrls: ["./material-request-detail-dialog.component.scss"],
})
export class MaterialRequestDetailDialogComponent implements OnInit {
  r: MaterialRequest;
  approver: ResolvedApprover | null = null;
  busy = false;
  noWarehouseRight: boolean;
  readonly statusLabel = STATUS_LABEL;
  private me = "";
  private allowApprove: boolean;
  private meLogin = "";

  constructor(
    private dialogRef: MatDialogRef<
      MaterialRequestDetailDialogComponent,
      boolean
    >,
    @Inject(MAT_DIALOG_DATA) data: MaterialRequestDetailDialogData,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private account: AccountService,
    private notify: NotificationService,
  ) {
    this.r = data.request;
    this.allowApprove = !!data.canApprove;
    this.noWarehouseRight = !!data.noWarehouseRight;
  }

  ngOnInit(): void {
    this.approver = this.scenarios.resolve(
      this.r.toWarehouse,
      "receive",
      this.r.scenarioId,
    );
    this.account.identity().subscribe((a) => {
      if (a) {
        this.meLogin = a.login;
        this.me = `${a.login} - ${[a.lastName, a.firstName].filter(Boolean).join(" ") || a.login}`;
      }
    });
  }

  get totalQty(): number {
    return this.r.items.reduce((s, i) => s + i.qty, 0);
  }

  get canApprove(): boolean {
    return this.allowApprove && this.r.status === "pending";
  }

  approve(): void {
    this.busy = true;
    // PENDING → APPROVED; approver = tài khoản người duyệt
    this.service.approve(this.r, this.meLogin).subscribe({
      next: () => {
        this.notify.success(`Đã duyệt ${this.r.code}`);
        this.dialogRef.close(true);
      },
      error: () => {
        this.busy = false;
        this.notify.error(`Không duyệt được ${this.r.code}`);
      },
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }
}

import { NgModule, Pipe, PipeTransform } from "@angular/core";
import { NzAlertModule } from "ng-zorro-antd/alert";
import { NzBadgeModule } from "ng-zorro-antd/badge";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzCardModule } from "ng-zorro-antd/card";
import { NzCheckboxModule } from "ng-zorro-antd/checkbox";
import { NzDatePickerModule } from "ng-zorro-antd/date-picker";
import { NzDescriptionsModule } from "ng-zorro-antd/descriptions";
import { NzDividerModule } from "ng-zorro-antd/divider";
import { NzEmptyModule } from "ng-zorro-antd/empty";
import { NzFormModule } from "ng-zorro-antd/form";
import { NzGridModule } from "ng-zorro-antd/grid";
import { NzIconModule } from "ng-zorro-antd/icon";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzInputNumberModule } from "ng-zorro-antd/input-number";
import { NzMessageModule } from "ng-zorro-antd/message";
import { NzModalModule } from "ng-zorro-antd/modal";
import { NzPopconfirmModule } from "ng-zorro-antd/popconfirm";
import { NzProgressModule } from "ng-zorro-antd/progress";
import { NzSelectModule } from "ng-zorro-antd/select";
import { NzSpaceModule } from "ng-zorro-antd/space";
import { NzSpinModule } from "ng-zorro-antd/spin";
import { NzStatisticModule } from "ng-zorro-antd/statistic";
import { NzSwitchModule } from "ng-zorro-antd/switch";
import { NzTableModule } from "ng-zorro-antd/table";
import { NzTabsModule } from "ng-zorro-antd/tabs";
import { NzTagModule } from "ng-zorro-antd/tag";
import { NzToolTipModule } from "ng-zorro-antd/tooltip";
import {
  ApartmentOutline,
  ArrowLeftOutline,
  BarcodeOutline,
  CaretRightOutline,
  CheckCircleFill,
  CheckOutline,
  ClearOutline,
  ClockCircleOutline,
  CloseCircleFill,
  DeleteOutline,
  DisconnectOutline,
  EditOutline,
  EyeOutline,
  FieldTimeOutline,
  FileExcelOutline,
  PauseOutline,
  PlusOutline,
  ReloadOutline,
  SaveOutline,
  ScanOutline,
  UnorderedListOutline,
  UserOutline,
} from "@ant-design/icons-angular/icons";
import { formatDateTime, formatNumber } from "./barcode-format";

const ICONS = [
  ApartmentOutline,
  ArrowLeftOutline,
  BarcodeOutline,
  CaretRightOutline,
  CheckCircleFill,
  CheckOutline,
  ClearOutline,
  ClockCircleOutline,
  CloseCircleFill,
  DeleteOutline,
  DisconnectOutline,
  EditOutline,
  EyeOutline,
  FieldTimeOutline,
  FileExcelOutline,
  PauseOutline,
  PlusOutline,
  ReloadOutline,
  SaveOutline,
  ScanOutline,
  UnorderedListOutline,
  UserOutline,
];

/** {{ value | bcDate }} -> dd/MM/yyyy HH:mm ; {{ value | bcDate: false }} -> dd/MM/yyyy */
@Pipe({ name: "bcDate", standalone: false })
export class BcDatePipe implements PipeTransform {
  transform(value: unknown, withTime = true): string {
    return formatDateTime(value, withTime);
  }
}

/** {{ 36000 | bcNumber }} -> 36.000 */
@Pipe({ name: "bcNumber", standalone: false })
export class BcNumberPipe implements PipeTransform {
  transform(value: unknown, fractionDigits?: number): string {
    return formatNumber(value, fractionDigits);
  }
}

const NZ_MODULES = [
  NzAlertModule,
  NzBadgeModule,
  NzButtonModule,
  NzCardModule,
  NzCheckboxModule,
  NzDatePickerModule,
  NzDescriptionsModule,
  NzDividerModule,
  NzEmptyModule,
  NzFormModule,
  NzGridModule,
  NzIconModule,
  NzInputModule,
  NzInputNumberModule,
  NzMessageModule,
  NzModalModule,
  NzPopconfirmModule,
  NzProgressModule,
  NzSelectModule,
  NzSpaceModule,
  NzSpinModule,
  NzStatisticModule,
  NzSwitchModule,
  NzTableModule,
  NzTabsModule,
  NzTagModule,
  NzToolTipModule,
];

/** Bộ component ng-zorro + pipe định dạng dùng cho các màn hình Quản lý barcode. */
@NgModule({
  imports: [NzIconModule.forChild(ICONS)],
  declarations: [BcDatePipe, BcNumberPipe],
  exports: [...NZ_MODULES, BcDatePipe, BcNumberPipe],
})
export class BarcodeUiModule {}

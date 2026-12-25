import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import {
  faHome,
  faTags,
  faCalendarDay,
  faTable,
  faInfoCircle,
  faNoteSticky,
  faQrcode,
  faSliders,
  faMicrochip,
  faDiagramProject,
  faIndustry,
  faBarcode,
  faClipboardCheck,
  faWarehouse,
  faPrint,
  faFileImport,
  faGears,
  faPallet,
  faDesktop,
  faListCheck,
  faCodeCompare,
  faBoxesStacked,
  faFileSignature,
  faStamp,
  faTruckRampBox,
  faWandMagicSparkles,
  faChartPie,
  faCircleQuestion,
  faSitemap,
  faUserCheck,
  faClockRotateLeft,
  IconDefinition,
} from "@fortawesome/free-solid-svg-icons";

import { LoginService } from "app/login/login.service";
import { AccountService } from "app/core/auth/account.service";
import { Account } from "app/core/auth/account.model";
import { TabService } from "app/layouts/tab-bar/tab.service";
import { MatDialog } from "@angular/material/dialog";
import {
  QuickScanDialogComponent,
  QuickScanResult,
} from "./quick-scan-dialog/quick-scan-dialog.component";

export interface MenuGroupItem {
  title: string;
  link: string;
  icon: IconDefinition;
}

export interface MenuGroup {
  title: string;
  icon: IconDefinition;
  submenus: MenuGroupItem[];
}

@Component({
  selector: "jhi-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.scss"],
  standalone: false,
})
export class HomeComponent implements OnInit {
  account: Account | null = null;
  readonly faQrcode = faQrcode;

  menuGroups: MenuGroup[] = [
    {
      title: "Profile Info",
      icon: faInfoCircle,
      submenus: [
        {
          title: "Quản lý thông số",
          link: "/quan-ly-thong-so",
          icon: faSliders,
        },
        { title: "Quản lý thiết bị", link: "/thiet-bi", icon: faMicrochip },
        {
          title: "Quản lý kịch bản",
          link: "/kich-ban",
          icon: faDiagramProject,
        },
        {
          title: "Sản xuất hàng ngày",
          link: "/san-xuat-hang-ngay",
          icon: faIndustry,
        },
      ],
    },
    {
      title: "Quản lý Mã vạch - Đóng gói",
      icon: faNoteSticky,
      submenus: [
        {
          title: "Quản lý mã vạch - đóng gói",
          link: "/warehouse-note-infos",
          icon: faBarcode,
        },
        {
          title: "Quản lý phê duyệt",
          link: "/warehouse-inbound-approvals",
          icon: faClipboardCheck,
        },
        { title: "Scan nhập WMS", link: "/scan-to-wms", icon: faWarehouse },
      ],
    },
    {
      title: "Tem In",
      icon: faTags,
      submenus: [
        // { title: "Thông tin tem sản xuất", link: "/lenh-san-xuat" },
        // { title: "Quản lý phê duyệt", link: "/chi-tiet-lenh-san-xuat" },
        {
          title: "Quản lý TEM vật tư",
          link: "/generate-tem-in",
          icon: faPrint,
        },
        {
          title: "Nhập thông tin TEM NCC",
          link: "/info-tem-ncc",
          icon: faFileImport,
        },
        {
          title: "Cấu hình TEM NCC",
          link: "/info-tem-ncc/config-tem-ncc",
          icon: faGears,
        },
        // { title: "Phê duyệt TEM NCC", link: "/approve-tem-ncc" },
        { title: "Quản lý pallet", link: "/pallet-management", icon: faPallet },
      ],
    },
    {
      title: "Kiểm tra Barcode",
      icon: faCalendarDay,
      submenus: [
        {
          title: "Danh sách thiết bị",
          link: "/quan-ly-thiet-bi",
          icon: faDesktop,
        },
        {
          title: "Quy trình đối chiếu",
          link: "/profile-check",
          icon: faListCheck,
        },
        {
          title: "Đối chiếu lệnh SX",
          link: "/doi-chieu-lenh-san-xuat",
          icon: faCodeCompare,
        },
      ],
    },
    {
      title: "Quản lý Vật tư",
      icon: faTable,
      submenus: [
        {
          title: "Danh sách vật tư",
          link: "/list-material",
          icon: faBoxesStacked,
        },
        {
          title: "Đề nghị lĩnh vật tư",
          link: "/material-request",
          icon: faFileSignature,
        },
        {
          title: "Phê duyệt đề nghị lĩnh",
          link: "/material-request/approval",
          icon: faStamp,
        },
        {
          title: "Xuất chuyển kho",
          link: "/warehouse-export",
          icon: faTruckRampBox,
        },
        {
          title: "Xuất kho khuyến nghị",
          link: "/warehouse-export-planning",
          icon: faWandMagicSparkles,
        },
        {
          title: "Dashboard vật tư",
          link: "/list-material/warehouse-summary",
          icon: faChartPie,
        },
        {
          title: "Vật tư không xác định",
          link: "/unknown-stock",
          icon: faCircleQuestion,
        },
        {
          title: "Kịch bản người duyệt",
          link: "/approval-scenario",
          icon: faSitemap,
        },
        {
          title: "Quản lý phê duyệt vật tư",
          link: "/approve-material-update",
          icon: faUserCheck,
        },
        {
          title: "Lịch sử phê duyệt vật tư",
          link: "/approve-material-history",
          icon: faClockRotateLeft,
        },
      ],
    },
  ];

  constructor(
    private accountService: AccountService,
    private loginService: LoginService,
    private router: Router,
    private tabService: TabService,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.accountService.identity().subscribe((account) => {
      this.account = account;
    });
  }

  login(): void {
    this.loginService.login();
  }

  /** Scan nhanh: mã thuộc đơn TBGH → mở chi tiết đơn và tự mở màn scan để quét tiếp */
  openQuickScan(): void {
    this.dialog
      .open<QuickScanDialogComponent, void, QuickScanResult>(
        QuickScanDialogComponent,
        { width: "92vw", maxWidth: "460px", autoFocus: false },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          void this.router.navigate(
            ["/info-tem-ncc/add-info-tem-ncc", result.deliveryId],
            { queryParams: { scan: "1" } },
          );
        }
      });
  }

  /**
   * Bấm chức năng ở trang chủ → mở tab giống khi chọn từ menu sidebar.
   * Ctrl / Cmd / Shift / chuột giữa → để trình duyệt mở cửa sổ mới, không tạo tab.
   */
  openFeature(item: { title: string; link: string }, event: MouseEvent): void {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    this.tabService.openTab(item.title, item.link);
  }
}

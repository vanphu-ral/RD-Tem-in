import { Injectable } from "@angular/core";
import {
  BehaviorSubject,
  Observable,
  Subject,
  catchError,
  firstValueFrom,
  forkJoin,
  map,
  of,
  retry,
  switchMap,
  takeUntil,
  tap,
  throwError,
} from "rxjs";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { environment } from "app/environments/environment";
import * as XLSX from "xlsx";
import * as FileSaver from "file-saver";
import { MaterialItem } from "../dialog/list-material-update-dialog";
import { AccountService } from "app/core/auth/account.service";
import { ApplicationConfigService } from "app/core/config/application-config.service";
import { AuthServerProvider } from "app/core/auth/auth-session.service";
import { MatTableDataSource } from "@angular/material/table";
import { WarehouseCacheService } from "./warehouse-cache.service";
import { extractReelIdBeforeHash } from "./scan-code.util";

// #region Interfaces
export interface RawGraphQLLocation {
  id: number;
  locationName: string;
  locationFullName: string;
}

//interface page cho phe duyet va lich su
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number; // current page
}

export interface UserSummary {
  username: string;
}

export interface RawGraphQLMaterial {
  select_update: boolean;
  checked: boolean;

  materialIdentifier: string;
  inventoryId: string;
  partNumber: string;

  lotNumber: string;
  userData4: string;
  /** Mã PO (User data 5) — chỉ có ở GET /api/inventory/{materialIdentifier} */
  userData5?: string;
  manufacturingDate?: string;
  itemName?: string;
  quantity: number;
  availableQuantity: number;
  calculatedStatus: string;
  locationId: string;
  locationName: string;
  locationFullName: string;
  parentLocationId: string;
  lastLocationId: string;
  expirationDate: string;
  status: string;
  receivedDate: string;
  updatedDate: string;
  updatedBy: string;
  materialType: string;
  checkinDate: string;
}

export interface DataSumary {
  availableQuantity: string;
  locationName: string;
  partNumber: string;
  quantity: string;
  recordCount: string;
  lotNumber: string;
  userData4: string;
  userData5: string;
  /** Tên vật tư từ SAP OITM (mã SAP = phần trước '-' của userData4). */
  itemName?: string;
  detailDataSource?: any;
}

export interface ApiMaterialResponse {
  totalItems: number;
  inventories: RawGraphQLMaterial[];
}

export interface updateHistoryData {
  requestID: number;
  Status: string;
  RequestDate: string;
  User: string;
  approver: string;
  requestType: string;
  note?: string;
  timeAction: string;
}

export interface approvalHistoryDetailData {
  requestID: number;
  Status: string;
  RequestDate: string;
  approver: string;
  requestType: string;
  timeAction: string;
  "Material ID": number;
  "Part Number": string;
  "User data 4": string;
  State: string;
  Location: string;
}

export interface inventory_update_requests {
  id: number | null;
  requestCode: string;
  createdTime: string;
  updatedTime: string;
  requestedBy: string;
  reqApprover: string;
  approvedBy: string;
  status: string;
}

export interface inventory_update_requests_detail {
  id: number | null;
  materialId: string;
  updatedBy: string;
  createdTime: string;
  updatedTime: string;
  productCode: string;
  productName: string;
  quantity: string;
  quantityChange: string;
  type: string;
  locationId: string;
  locationName: string;
  expiredTime: string;
  status: string;
  requestId: string | null;
}
export interface inventory_update_requests_history_detail {
  id: number | null;
  materialId: string;
  requestedTime: string;
  approvedTime: string;
  requestedBy: string;
  approvedBy: string;
  oldLocation: string;
  newLocation: string;
  expiredTime: string;
  requestType: string;
  quantity: string;
  quantityChange: string;
  status: string;
  requestCode: string | null;
}

export interface UpdateRequestInfo {
  request: inventory_update_requests;
  detail: inventory_update_requests_detail[];
}

export interface UpdateInfo {
  request: inventory_update_requests;
  detail: inventory_update_requests_detail[];
}

interface MaterialsQueryResponse {
  getAllInventory: RawGraphQLMaterial[];
}

interface AllUpdateRequestQueryResponse {
  getAllInventoryUpdateRequests: inventory_update_requests[];
}

interface UpdateRequestDetailQueryResponse {
  getInventoryUpdateRequestsDetailByRequestId: inventory_update_requests_detail[];
}

interface LocationQueryResponse {
  allLocations: RawGraphQLLocation[];
}

// interface SumaryByPart {
//   "partNumber ": string;
//   "totalQuantity ": string;
//   totalAvailableQuantity: number;
//   recordCount: number;
//   details: Detail;
// }
// interface SumaryByUserData4 {
//   "partNumber ": string;
//   "userData4 ": string;
//   totalQuantity: number;
//   totalAvailableQuantity: number;
//   recordCount: 3;
//   details: Detail;
// }
// interface SumaryByLocation {
//   "locationName ": string;
//   "partNumber ": string;
//   totalQuantity: number;
//   totalAvailableQuantity: number;
//   recordCount: 3;
//   details: Detail;
// }
// interface SumaryByLot {
//   "partNumber ": string;
//   "lotNumber ": string;
//   totalQuantity: number;
//   totalAvailableQuantity: number;
//   recordCount: 3;
//   details: Detail;
// }

// interface Detail {
//   partnumber: string;
//   lotNumber: string;
//   userData4: string;
//   locationName: string;
//   availableQuantity: number;
//   receivedDate: string;
//   expirationDate: string;
//   status: string;
// }

export interface APISumaryResponse {
  totalItems: number;
  inventories: DataSumary[];
}

export interface WarehouseSummaryStats {
  warehouseCount: number;
  locationCount: number;
  emptyLocationCount: number;
  availableQuantity: number;
  materialTypeCount: number;
  unavailableQuantity: number;
}

export interface WarehouseAreaOption {
  areaId: number;
  areaName: string;
  areaDescription: string;
}

export interface WarehouseAreaSummaryRow {
  areaCode: string;
  areaName: string;
  materialType: string;
  quantity: number;
  materialIdentifierCount: number;
}

export interface WarehouseSummaryResponse {
  totalItems: number;
  stats: WarehouseSummaryStats;
  inventories: WarehouseAreaSummaryRow[];
  overviewAreas?: WarehouseOverviewArea[];
  overviewMaterialTypes?: WarehouseOverviewMaterialType[];
}

export interface WarehouseOverviewArea {
  areaCode: string;
  areaName: string;
  quantity: number;
  materialIdentifierCount: number;
  materialTypeCount: number;
  materialTypes: string[];
}

export interface WarehouseOverviewMaterialType {
  materialType: string;
  warehouseCount: number;
  quantity: number;
  materialIdentifierCount: number;
}

export interface WarehouseSummaryFilters {
  warehouseName?: string;
  warehouseAreaName?: string;
  materialType?: string;
  pageNumber?: number;
  itemPerPage?: number;
  refreshCache?: boolean;
  includeOverview?: boolean;
}

export interface WarehouseAreaLocation {
  locationId: number;
  locationName: string;
  locationFullName: string;
  xPos?: number | null;
  yPos?: number | null;
  productLimit?: number | null;
  totalQuantity: number;
  materialIdentifierCount: number;
  materialTypeCount: number;
  dominantMaterialType: string;
  containsSelectedMaterialType: boolean;
  empty: boolean;
  materialTypes: string[];
  itemCodes?: string[];
}

export interface WarehouseAreaInventoryItemsResponse {
  items: WarehouseAreaInventoryItem[];
  totalCount: number;
  previewLimit?: number | null;
  previewLimited?: boolean;
}

export type WarehouseMaterialSearchField = "name" | "sap";

export interface WarehouseAreaInventoryItem {
  locationId: number;
  locationName: string;
  locationFullName: string;
  materialIdentifier: string;
  itemCode: string;
  materialName: string;
  partNumber: string;
  quantity: number;
  status: string | number;
  lotNumber: string;
  materialType: string;
}

export interface WarehouseAreaMaterialGroupLocation {
  locationId: number;
  locationName: string;
  quantity: number;
  materialIdentifierCount?: number;
}

export interface WarehouseAreaMaterialGroup {
  groupKey: string;
  itemCode: string;
  materialName: string;
  materialType: string;
  totalQuantity: number;
  materialIdentifierCount: number;
  locationSummaries: WarehouseAreaMaterialGroupLocation[];
}

export interface WarehouseAreaMaterialGroupsResponse {
  groups: WarehouseAreaMaterialGroup[];
  totalCount: number;
  previewLimit?: number | null;
  previewLimited?: boolean;
}

export interface WarehouseAreaLocationsResponse {
  areaCode: string;
  areaName: string;
  selectedMaterialType: string;
  legendMaterialTypes: string[];
  locations: WarehouseAreaLocation[];
  totalCount: number;
}

export interface WarehouseFloorPlanContext {
  areaCode: string;
  areaName: string;
  materialType: string;
}

export interface WarehouseLocationInventoryRow {
  materialIdentifier?: string;
  materialName?: string;
  userData4?: string;
  itemCode?: string;
  partNumber?: string;
  quantity?: number;
  status?: string | number;
  lotNumber?: string;
  materialType?: string;
  locationFullName?: string;
  updatedDate?: string;
}

export interface WarehouseLocationMaterialFilters {
  qrCode?: string;
  materialName?: string;
  itemCode?: string;
  partNumber?: string;
  lotNumber?: string;
  materialType?: string;
  status?: string;
  locationFullName?: string;
}

export interface WarehouseLocationMaterialsResponse {
  items: WarehouseLocationInventoryRow[];
  totalCount: number;
  page: number;
  size: number;
}

export interface ItemDataDto {
  itemCode?: string;
  itemName?: string;
  uIGroupName?: string;
}

export interface APIDetailResponse {
  inventories: RawGraphQLMaterial[];
  totalItems: number;
}

@Injectable({
  providedIn: "root",
})
export class ListMaterialService {
  fileType =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8";
  fileExtension = ".xlsx";

  public approvalHistoryDetailData$!: Observable<approvalHistoryDetailData[]>;
  public updateRequestData$!: Observable<inventory_update_requests[]>;
  public updateRequestDetail$!: Observable<inventory_update_requests_detail[]>;
  public updateHistoryData$!: Observable<updateHistoryData[]>;
  public _totalCount = new BehaviorSubject<number>(0);
  public totalCount$ = this._totalCount.asObservable();
  public materialsData$!: Observable<RawGraphQLMaterial[]>;
  public selectedIds$!: Observable<string[]>;
  public locationsData$!: Observable<RawGraphQLLocation[]>;
  public sumaryData$: Observable<DataSumary[]>;
  //  lấy dữ liệu tổng hợp
  //  url api tong hop
  public apiSumaryByPart = this.applicationConfigService.getEndpointFor(
    "/api/inventory/group-by-part-number",
  );
  public apiGetApprovers =
    "http://192.168.68.90:8080/auth/admin/realms/QLSX/users";

  public apiSumaryByLot = this.applicationConfigService.getEndpointFor(
    "/api/inventory/group-by-lot-number",
  );
  public apiSumaryByUserData4 = this.applicationConfigService.getEndpointFor(
    "/api/inventory/group-by-user-data-4",
  );
  public apiSumaryByUserData5 = this.applicationConfigService.getEndpointFor(
    "/api/inventory/group-by-user-data-5",
  );
  public apiSumaryByLocation = this.applicationConfigService.getEndpointFor(
    "/api/inventory/group-by-location-name",
  );
  public apiWarehouseSummary = this.applicationConfigService.getEndpointFor(
    "/api/inventory/warehouse-summary",
  );
  public _selectedIds = new BehaviorSubject<string[]>([]);
  public selectedItems$: Observable<RawGraphQLMaterial[]> = this._selectedIds
    .asObservable()
    .pipe(
      map((ids) =>
        ids
          .map((id) => this._materialsCache.get(id))
          .filter((i): i is RawGraphQLMaterial => !!i),
      ),
    );

  private _summaryDataSource = new BehaviorSubject<DataSumary[]>([]);
  private _SumaryData = new BehaviorSubject<DataSumary[]>([]);
  private currentItems: any[] = [];
  private isLocationLoaded = false;
  private isFetchingLocations = false;
  private locationInitPromise: Promise<void> | null = null;
  // public get summaryData$(): Observable<DataSumary[]> {
  //   return this.summaryDataSource.asObservable();
  // }

  private _approvalHistoryDetailData = new BehaviorSubject<
    approvalHistoryDetailData[]
  >([]);
  private _allInventoryUpdateRequests = new BehaviorSubject<
    inventory_update_requests[]
  >([]);
  private _requestDetail = new BehaviorSubject<
    inventory_update_requests_detail[]
  >([]);
  private _updateHistoryData = new BehaviorSubject<updateHistoryData[]>([]);

  private _materialsData = new BehaviorSubject<RawGraphQLMaterial[]>([]);
  private _materialsCache = new Map<string, RawGraphQLMaterial>();
  private _locationsData = new BehaviorSubject<RawGraphQLLocation[]>([]);
  private _selectedItems = new BehaviorSubject<RawGraphQLMaterial[]>([]);
  private destroy$ = new Subject<void>();
  private approverCache: UserSummary[] | null = null;
  // private restBaseUrl = environment.restApiBaseUrl;

  private apiMaterialUrl =
    this.applicationConfigService.getEndpointFor("/api/inventory");

  private apiRequest =
    this.applicationConfigService.getEndpointFor("/api/request");

  // private apiRequest = "http://localhost:8085" + "/api/request";
  //  private apiUrl_post_request_update = this.restBaseUrl + "/api/request";

  private apiUrl_post_request_update =
    this.applicationConfigService.getEndpointFor("api/request");

  private apiUrl_post_update =
    this.applicationConfigService.getEndpointFor("api/request");

  private apiUrl_post_update_approve =
    this.applicationConfigService.getEndpointFor("api/update");

  private apiSumaryDetail = this.applicationConfigService.getEndpointFor(
    "/api/inventory/detail",
    // );
    // private apiSumaryDetail = this.applicationConfigService.getEndpointFor(
    //   "/api/inventory",
  );
  private apiRequestDetail = this.applicationConfigService.getEndpointFor(
    "/api/request/detail",
  ); // + /requestCode : lấy chi tiết

  private apiRequestHistory = this.applicationConfigService.getEndpointFor(
    "/api/request/history",
  ); // post lấy theo tháng, +/requestCode : lấy chi tiết

  private apiRequestHistoryDetail =
    this.applicationConfigService.getEndpointFor("/api/request/history/detail");
  private apiLocations =
    this.applicationConfigService.getEndpointFor("/api/location");

  // private apiItemData = this.applicationConfigService.getEndpointFor(
  //   "/api/item-data",
  // );

  // private apiItemData = "http://192.168.10.99:8085/api/item-data"
  private apiItemData =
    this.applicationConfigService.getEndpointFor("/api/sap-oitms");

  /** Cache itemName theo mã vật tư (phần trước dấu '-' của userData4). */
  private _itemNameCache = new Map<string, string>();
  private _groupNameCache = new Map<string, string>();

  /**
   * Cache kết quả tìm kiếm list trong phiên (in-memory).
   * Key = JSON body request đã chuẩn hóa; quay lại cùng filter/page → không gọi API.
   */
  private readonly searchResultCache = new Map<string, ApiMaterialResponse>();
  private readonly SEARCH_CACHE_MAX_ENTRIES = 40;

  private _materialsDataFetchedOnce = false;
  private readonly defaultPageSize = 20;

  private _updatedInventoryIds = new Set<string>();

  private _updateManageData = new BehaviorSubject<inventory_update_requests[]>(
    [],
  );

  constructor(
    private http: HttpClient,
    private accountService: AccountService,
    private authServer: AuthServerProvider,
    private applicationConfigService: ApplicationConfigService,
    private warehouseCache: WarehouseCacheService,
  ) {
    const savedItems = sessionStorage.getItem("selectedMaterials");
    if (savedItems) {
      try {
        const items: RawGraphQLMaterial[] = JSON.parse(savedItems);
        this._selectedItems.next(items);
        this._selectedIds.next(items.map((i) => i.inventoryId));
        items.forEach((i) => this._materialsCache.set(i.inventoryId, i));
      } catch {
        //err
      }
    }
    this.refreshSelectedItems();
    this.loadSelectedIds();
    // this.fetchMaterialsData(1, this.defaultPageSize)
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe();

    // this.fetchAllInventoryUpdateRequests();
    this.approvalHistoryDetailData$ =
      this._approvalHistoryDetailData.asObservable();
    this.updateRequestData$ = this._allInventoryUpdateRequests.asObservable();
    this.updateRequestDetail$ = this._requestDetail.asObservable();
    this.updateHistoryData$ = this._updateHistoryData.asObservable();
    this.totalCount$ = this._totalCount.asObservable();
    this.materialsData$ = this._materialsData.asObservable();
    this.selectedIds$ = this._selectedIds.asObservable();
    this.locationsData$ = this._locationsData.asObservable();
    this.sumaryData$ = this._SumaryData.asObservable();
  }

  public exportExcel(jsonData: any[], fileName: string): void {
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(jsonData);
    const wb: XLSX.WorkBook = { Sheets: { data: ws }, SheetNames: ["data"] };
    const excelBuffer: any = XLSX.write(wb, {
      bookType: "xlsx",
      type: "array",
    });
    this.saveExcelFile(excelBuffer, fileName);
  }

  // lấy dữ liệu trang tổng hợp
  // fetchDataSumary(apiUrl: string, body: any): Observable<APISumaryResponse> {
  //   console.log(body);
  //   console.log(apiUrl);
  //   return this.http.post<APISumaryResponse>(apiUrl, body).pipe(
  //     tap((response) => {
  //       console.log(response);
  //       if (response?.inventories) {
  //         this._totalCount.next(response.totalItems);
  //         this._SumaryData.next(response.inventories);
  //       } else {
  //         this._SumaryData.next([]);
  //       }
  //     }),
  //     catchError((err) => {
  //       console.error("Lỗi khi lấy dữ liệu cho chế độ ", err);
  //       this._SumaryData.next([]);
  //       return of({ inventories: [], totalItems: 0 } as APISumaryResponse);
  //     }),
  //   );
  // }
  /** Lấy mã vật tư từ userData4 dạng "00088324-260204" → "00088324". */
  extractItemCodeFromUserData4(
    userData4: string | null | undefined,
  ): string | null {
    if (!userData4?.trim()) {
      return null;
    }
    const code = userData4.trim().split("-")[0]?.trim();
    return code || null;
  }

  /** Lấy token tìm QR: phần trước dấu # đầu tiên trong materialIdentifier. */
  extractQrSearchToken(value: string | null | undefined): string {
    const trimmed = (value ?? "").trim();
    if (!trimmed) {
      return "";
    }
    const hashIndex = trimmed.indexOf("#");
    return hashIndex >= 0 ? trimmed.slice(0, hashIndex).trim() : trimmed;
  }

  getItemDataByItemCode(itemCode: string): Observable<ItemDataDto | null> {
    const code = itemCode.trim();
    if (!code) {
      return of(null);
    }
    return this.http
      .get<
        Array<{
          itemCode?: string;
          itemName?: string;
          uIGroupName?: string;
          uPartNumber?: string | null;
        }>
      >(`${this.apiItemData}/itemCode/${encodeURIComponent(code)}`)
      .pipe(
        map((items) => {
          const first =
            Array.isArray(items) && items.length > 0 ? items[0] : null;
          if (!first) {
            return null;
          }
          const dto: ItemDataDto = {
            itemCode: first.itemCode ?? code,
            itemName: first.itemName ?? "",
            uIGroupName: first.uIGroupName ?? "",
          };
          this._itemNameCache.set(code, dto.itemName ?? "");
          this._groupNameCache.set(code, dto.uIGroupName ?? "");
          return dto;
        }),
        catchError(() => of(null)),
      );
  }

  /**
   * Gắn itemName cho danh sách vật tư trang hiện tại.
   * Chỉ gọi API cho mã chưa có trong cache; các mã trùng chỉ gọi 1 lần.
   * Giới hạn concurrency để tránh bão request làm chậm trang.
   */
  enrichMaterialsWithItemNames(
    materials: RawGraphQLMaterial[],
  ): Observable<RawGraphQLMaterial[]> {
    if (!materials.length) {
      return of([]);
    }

    // Ưu tiên hiển thị materialName từ DB ngay nếu đã có
    const withDbName = materials.map((m) => ({
      ...m,
      itemName:
        m.itemName ?? (m as { materialName?: string }).materialName ?? "",
    }));

    const itemCodes = [
      ...new Set(
        withDbName
          .map((m) => this.extractItemCodeFromUserData4(m.userData4))
          .filter((code): code is string => !!code),
      ),
    ];

    const uncachedCodes = itemCodes.filter(
      (code) => !this._itemNameCache.has(code),
    );

    if (uncachedCodes.length === 0) {
      return of(this.applyItemNamesToMaterials(withDbName));
    }

    // Nạp cache theo lô nhỏ (tránh forkJoin hàng chục request cùng lúc)
    const batchSize = 5;
    let chain: Observable<unknown> = of(null);
    for (let i = 0; i < uncachedCodes.length; i += batchSize) {
      const batch = uncachedCodes.slice(i, i + batchSize);
      chain = chain.pipe(
        switchMap(() =>
          forkJoin(
            batch.map((code) =>
              this.getItemDataByItemCode(code).pipe(
                map((data) => {
                  this._itemNameCache.set(code, data?.itemName ?? "");
                  return true;
                }),
                catchError(() => {
                  this._itemNameCache.set(code, "");
                  return of(false);
                }),
              ),
            ),
          ),
        ),
      );
    }

    return chain.pipe(map(() => this.applyItemNamesToMaterials(withDbName)));
  }

  /** Gắn itemName cho dòng tổng hợp theo userData4 (view summary userData4). */
  enrichSummaryRowsWithItemNames(rows: DataSumary[]): Observable<DataSumary[]> {
    if (!rows.length) {
      return of([]);
    }

    const itemCodes = [
      ...new Set(
        rows
          .map((r) => this.extractItemCodeFromUserData4(r.userData4))
          .filter((code): code is string => !!code),
      ),
    ];

    const uncachedCodes = itemCodes.filter(
      (code) => !this._itemNameCache.has(code),
    );

    const apply = (): DataSumary[] =>
      rows.map((r) => {
        const code = this.extractItemCodeFromUserData4(r.userData4);
        return {
          ...r,
          itemName: code ? (this._itemNameCache.get(code) ?? "") : "",
        };
      });

    if (uncachedCodes.length === 0) {
      return of(apply());
    }

    return forkJoin(
      uncachedCodes.map((code) =>
        this.getItemDataByItemCode(code).pipe(
          map((data) => {
            this._itemNameCache.set(code, data?.itemName ?? "");
          }),
          catchError(() => {
            this._itemNameCache.set(code, "");
            return of(undefined);
          }),
        ),
      ),
    ).pipe(map(() => apply()));
  }

  fetchDataSumary(apiUrl: string, body: any): Observable<APISumaryResponse> {
    // console.log(body, apiUrl);
    return this.http.post<APISumaryResponse>(apiUrl, body).pipe(
      catchError((err) => {
        console.error("Lỗi khi lấy dữ liệu summary: ", err);

        return of({ inventories: [], totalItems: 0 } as APISumaryResponse);
      }),
    );
  }

  fetchWarehouseSummary(
    filters: WarehouseSummaryFilters,
  ): Observable<WarehouseSummaryResponse> {
    const body = {
      warehouseName: filters.warehouseName ?? "",
      warehouseAreaName: filters.warehouseAreaName ?? "",
      materialType: filters.materialType ?? "",
      pageNumber: filters.pageNumber ?? 1,
      itemPerPage: filters.itemPerPage ?? 50,
      includeOverview: filters.includeOverview ?? false,
    };

    const options = filters.refreshCache
      ? { params: { refreshCache: "true" } }
      : {};

    return this.http
      .post<WarehouseSummaryResponse>(this.apiWarehouseSummary, body, options)
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy tổng hợp kho: ", err);
          return of({
            totalItems: 0,
            stats: {
              warehouseCount: 0,
              locationCount: 0,
              emptyLocationCount: 0,
              availableQuantity: 0,
              materialTypeCount: 0,
              unavailableQuantity: 0,
            },
            inventories: [],
          });
        }),
      );
  }

  fetchWarehouseAreas(): Observable<WarehouseAreaOption[]> {
    return this.http
      .get<WarehouseAreaOption[]>(`${this.apiLocations}/area`)
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy danh sách kho: ", err);
          return of([]);
        }),
      );
  }

  fetchWarehouseMaterialTypes(): Observable<string[]> {
    return this.http
      .get<string[]>(`${this.apiWarehouseSummary}/material-types`)
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy danh sách chủng loại: ", err);
          return of([]);
        }),
      );
  }

  fetchWarehouseAreaLocations(params: {
    areaCode: string;
    areaName?: string;
    materialType?: string;
    locationSearch?: string;
  }): Observable<WarehouseAreaLocationsResponse> {
    const query = new URLSearchParams();
    query.set("areaCode", params.areaCode ?? "");
    query.set("areaName", params.areaName ?? "");
    query.set("materialType", params.materialType ?? "");
    query.set("locationSearch", params.locationSearch ?? "");
    return this.http
      .get<WarehouseAreaLocationsResponse>(
        `${this.apiWarehouseSummary}/area-locations?${query.toString()}`,
      )
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy sơ đồ location theo kho: ", err);
          return of({
            areaCode: params.areaCode ?? "",
            areaName: params.areaName ?? "",
            selectedMaterialType: params.materialType ?? "",
            legendMaterialTypes: [],
            locations: [],
            totalCount: 0,
          });
        }),
      );
  }

  fetchWarehouseAreaMaterials(params: {
    areaCode: string;
    areaName?: string;
    materialSearch?: string;
    searchField?: WarehouseMaterialSearchField;
    previewLimit?: number;
  }): Observable<WarehouseAreaInventoryItemsResponse> {
    const query = new URLSearchParams();
    query.set("areaCode", params.areaCode ?? "");
    query.set("areaName", params.areaName ?? "");
    query.set("materialSearch", params.materialSearch ?? "");
    query.set("searchField", params.searchField ?? "sap");
    if (params.previewLimit != null) {
      query.set("previewLimit", String(params.previewLimit));
    }
    return this.http
      .get<WarehouseAreaInventoryItemsResponse>(
        `${this.apiWarehouseSummary}/area-materials?${query.toString()}`,
      )
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy vật tư theo khu vực kho: ", err);
          return of({
            items: [],
            totalCount: 0,
            previewLimit: params.previewLimit ?? 100,
            previewLimited: false,
          });
        }),
      );
  }

  fetchWarehouseAreaMaterialGroups(params: {
    areaCode: string;
    areaName?: string;
    materialSearch?: string;
    searchField?: WarehouseMaterialSearchField;
    previewLimit?: number;
  }): Observable<WarehouseAreaMaterialGroupsResponse> {
    const query = new URLSearchParams();
    query.set("areaCode", params.areaCode ?? "");
    query.set("areaName", params.areaName ?? "");
    query.set("materialSearch", params.materialSearch ?? "");
    query.set("searchField", params.searchField ?? "sap");
    if (params.previewLimit != null) {
      query.set("previewLimit", String(params.previewLimit));
    }
    return this.http
      .get<WarehouseAreaMaterialGroupsResponse>(
        `${this.apiWarehouseSummary}/area-material-groups?${query.toString()}`,
      )
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy nhóm vật tư theo khu vực kho: ", err);
          return of({
            groups: [],
            totalCount: 0,
            previewLimit: params.previewLimit ?? 100,
            previewLimited: false,
          });
        }),
      );
  }

  fetchLocationInventoryMaterials(
    locationFullName: string,
  ): Observable<WarehouseLocationInventoryRow[]> {
    const encoded = encodeURIComponent(locationFullName);
    const url = this.applicationConfigService.getEndpointFor(
      `/api/inventory/scan/${encoded}`,
    );
    return this.http.get<WarehouseLocationInventoryRow[]>(url).pipe(
      switchMap((rows) => this.enrichLocationInventoryRows(rows ?? [])),
      catchError((err) => {
        if (err.status === 404) {
          return of([]);
        }
        console.error("Lỗi khi lấy vật tư theo location: ", err);
        return of([]);
      }),
    );
  }

  fetchLocationInventoryMaterialsPage(
    locationFullName: string,
    page: number,
    size: number,
    filters: WarehouseLocationMaterialFilters = {},
  ): Observable<WarehouseLocationMaterialsResponse> {
    let params = new HttpParams()
      .set("locationName", locationFullName)
      .set("page", String(page))
      .set("size", String(size));

    const setIfPresent = (key: string, value?: string): void => {
      const normalized = (value ?? "").trim();
      if (normalized) {
        params = params.set(key, normalized);
      }
    };

    setIfPresent("qrCode", this.extractQrSearchToken(filters.qrCode));
    setIfPresent("materialName", filters.materialName);
    setIfPresent("itemCode", filters.itemCode);
    setIfPresent("partNumber", filters.partNumber);
    setIfPresent("lotNumber", filters.lotNumber);
    setIfPresent("materialType", filters.materialType);
    setIfPresent("status", filters.status);
    setIfPresent("locationFullName", filters.locationFullName);

    const url = this.applicationConfigService.getEndpointFor(
      "/api/inventory/warehouse-summary/location-materials",
    );
    return this.http
      .get<WarehouseLocationMaterialsResponse>(url, { params })
      .pipe(
        catchError((err) => {
          console.error("Lỗi khi lấy vật tư theo location (phân trang): ", err);
          return of({
            items: [],
            totalCount: 0,
            page,
            size,
          });
        }),
      );
  }

  //  lấy dư liệu cho trang danh sach

  fetchMaterialsData(
    pageIndex: number,
    limit: number, // Số lượng item/trang
    filters?: Record<string, any>,
  ): Observable<ApiMaterialResponse> {
    const f = filters ?? {};
    const modeOf = (key: string, fallback = "contains"): string => {
      const raw = f[`${key}Mode`];
      return typeof raw === "string" && raw.trim() !== "" ? raw : fallback;
    };

    const toNullableNumber = (
      value: number | string | null | undefined,
    ): number | null => {
      if (value == null || value === "") {
        return null;
      }
      const n =
        typeof value === "number" ? value : Number(String(value).trim());
      return Number.isFinite(n) ? n : null;
    };

    // itemName (UI) → materialName (DB Inventroy_MaterialName)
    const materialName = f.materialName ?? f.itemName ?? "";
    const materialNameMode = f.materialNameMode ?? f.itemNameMode ?? "contains";

    const body = {
      materialIdentifier: f.materialIdentifier ?? "",
      materialIdentifierMode: modeOf("materialIdentifier"),
      status: f.status ?? "",
      statusMode: modeOf("status", f.status ? "equals" : "contains"),
      partNumber: f.partNumber ?? "",
      partNumberMode: modeOf("partNumber"),
      quantity: toNullableNumber(f.quantity),
      quantityMode: modeOf("quantity"),
      availableQuantity: toNullableNumber(f.availableQuantity),
      availableQuantityMode: modeOf("availableQuantity"),
      lotNumber: f.lotNumber ?? "",
      lotNumberMode: modeOf("lotNumber"),
      userData4: f.userData4 ?? "",
      userData4Mode: modeOf("userData4"),
      userData5: f.userData5 ?? "",
      userData5Mode: modeOf("userData5"),
      locationName: f.locationName ?? "",
      locationNameMode: modeOf("locationName"),
      expirationDate: f.expirationDate ?? "",
      expirationDateMode: modeOf(
        "expirationDate",
        f.expirationDate ? "equals" : "contains",
      ),
      updatedDate: f.updatedDate ?? "",
      updatedDateMode: modeOf(
        "updatedDate",
        f.updatedDate ? "equals" : "contains",
      ),
      calculatedStatus: f.calculatedStatus ?? "",
      calculatedStatusMode: modeOf("calculatedStatus"),
      trackingType: f.trackingType ?? "",
      trackingTypeMode: modeOf("trackingType"),
      updatedBy: f.updatedBy ?? "",
      updatedByMode: modeOf("updatedBy"),
      manufacturingDate: f.manufacturingDate ?? "",
      manufacturingDateMode: modeOf(
        "manufacturingDate",
        f.manufacturingDate ? "equals" : "contains",
      ),
      materialType: f.materialType ?? "",
      materialTypeMode: modeOf("materialType"),
      checkinDate: f.checkinDate ?? "",
      checkinDateMode: modeOf(
        "checkinDate",
        f.checkinDate ? "equals" : "contains",
      ),
      receivedDate: f.receivedDate ?? "",
      receivedDateMode: modeOf(
        "receivedDate",
        f.receivedDate ? "equals" : "contains",
      ),
      rankAp: f.rankAp ?? "",
      rankApMode: modeOf("rankAp"),
      rankQuang: f.rankQuang ?? "",
      rankQuangMode: modeOf("rankQuang"),
      rankMau: f.rankMau ?? "",
      rankMauMode: modeOf("rankMau"),
      materialName,
      materialNameMode,
      pageNumber: pageIndex,
      itemPerPage: limit,
    };

    const cacheKey = this.buildSearchCacheKey(body);
    const cached = this.searchResultCache.get(cacheKey);
    if (cached) {
      // LRU: đưa key lên cuối
      this.searchResultCache.delete(cacheKey);
      this.searchResultCache.set(cacheKey, cached);
      const hit: ApiMaterialResponse = {
        totalItems: cached.totalItems,
        inventories: (cached.inventories ?? []).map(
          (row): RawGraphQLMaterial => ({ ...row }),
        ),
      };
      return of(hit).pipe(
        tap((response) => this.applyMaterialsResponse(response)),
      );
    }

    // console.log("Request Body:", JSON.stringify(body, null, 2));

    return this.http.post<ApiMaterialResponse>(this.apiMaterialUrl, body).pipe(
      tap((response) => {
        this.putSearchResultCache(cacheKey, response);
        this.applyMaterialsResponse(response);
      }),
      catchError((err) => {
        console.error("API Error:", err);
        this._materialsData.next([]);
        this._totalCount.next(0);
        return of({ totalItems: 0, inventories: [] });
      }),
    );
  }

  /** Xóa cache kết quả tìm kiếm (Refresh / sau khi cập nhật dữ liệu). */
  public clearSearchResultCache(): void {
    this.searchResultCache.clear();
  }

  fetchAllInventoryUpdateRequests(
    page: number = 0,
    size: number = 50,
    status?: string,
  ): void {
    const params: any = {
      page: page.toString(),
      size: size.toString(),
    };

    if (status) {
      params.status = status;
    }

    this.http
      .get<PageResponse<inventory_update_requests>>(this.apiRequest, { params })
      .subscribe({
        next: (res) => {
          if (Array.isArray(res.content)) {
            this._allInventoryUpdateRequests.next(res.content);
          } else {
            this._allInventoryUpdateRequests.next([]);
          }
        },
        error: (err) => {
          console.error(
            "Error fetching paginated inventory update requests:",
            err,
          );
          this._allInventoryUpdateRequests.next([]);
        },
      });
  }

  //danh sach phe duyet
  fetchPendingInventoryUpdateRequests(
    page: number = 0,
    size: number = 50,
  ): Observable<PageResponse<inventory_update_requests>> {
    const params = {
      page: page.toString(),
      size: size.toString(),
    };

    return this.http.get<PageResponse<inventory_update_requests>>(
      `${this.apiRequest}/pending`,
      { params },
    );
  }

  //danh sach lich su
  fetchHistoryInventoryUpdateRequests(
    page: number = 0,
    size: number = 50,
  ): Observable<PageResponse<inventory_update_requests>> {
    const params = {
      page: page.toString(),
      size: size.toString(),
    };

    return this.http.get<PageResponse<inventory_update_requests>>(
      `${this.apiRequest}/history`,
      { params },
    );
  }

  public clearSelection(): void {
    this._selectedItems.next([]);
    this._selectedIds.next([]);
    sessionStorage.removeItem("selectedMaterials");
    sessionStorage.removeItem("selectedMaterialIds");
    this._materialsCache.clear();
  }

  public toggleItemSelection(materialId: string): void {
    const cacheItem = this._materialsCache.get(materialId);
    if (!cacheItem) {
      return;
    }

    const items = [...this._selectedItems.value];
    const idx = items.findIndex((i) => i.inventoryId === materialId);

    if (idx >= 0) {
      items.splice(idx, 1);
    } else {
      items.push(cacheItem);
    }

    this._selectedItems.next(items);
    this._selectedIds.next(items.map((i) => i.inventoryId));
    this.persistSelection();
  }

  persistSelection(): void {
    const items = this._selectedItems.value;
    sessionStorage.setItem("selectedMaterials", JSON.stringify(items));
    sessionStorage.setItem(
      "selectedMaterialIds",
      JSON.stringify(items.map((i) => i.inventoryId)),
    );
  }

  public selectItems(ids: string[]): void {
    const items = [...this._selectedItems.value];
    ids.forEach((id) => {
      if (!items.find((i) => i.inventoryId === id)) {
        const cacheItem = this._materialsCache.get(id);
        if (cacheItem) {
          items.unshift(cacheItem);
        }
      }
    });
    this._selectedItems.next(items);
    this._selectedIds.next(items.map((i) => i.inventoryId));
    this.persistSelection();
  }

  public deselectItems(ids: string[]): void {
    let items = [...this._selectedItems.value];
    items = items.filter((i) => !ids.includes(i.inventoryId));
    this._selectedItems.next(items);
    this._selectedIds.next(items.map((i) => i.inventoryId));
    this.persistSelection();
  }
  mergeChecked(page: RawGraphQLMaterial[]): RawGraphQLMaterial[] {
    const ids = this._selectedIds.value;
    return page.map((item) => ({
      ...item,
      checked: ids.includes(item.inventoryId),
    }));
  }
  updatePageData(pageItems: RawGraphQLMaterial[]): void {
    pageItems.forEach((i) => this._materialsCache.set(i.inventoryId, i));
    this._materialsData.next(pageItems);
  }

  getPageWithSelection(pageItems: RawGraphQLMaterial[]): RawGraphQLMaterial[] {
    const ids = this._selectedIds.value;
    return pageItems.map((item) => ({
      ...item,
      checked: ids.includes(item.inventoryId),
    }));
  }

  public getDetailSumary(
    pageIndex: number,
    limit: number,
    filters?: {
      partNumber?: string;
      locationName?: string;
      userData4?: string;
      userData5?: string;
      lotNumber?: string;
      materialIdentifier?: string;
    },
  ): Observable<APIDetailResponse> {
    // console.log("Đang gọi API lấy chi tiết summary...");
    const url = this.apiSumaryDetail;
    const safeFilters = filters ?? {};
    const body: any = {
      partNumber: safeFilters.partNumber ?? "",
      locationName: safeFilters.locationName ?? "",
      userData4: safeFilters.userData4 ?? "",
      userData5: safeFilters.userData5 ?? "",
      lotNumber: safeFilters.lotNumber ?? "",
      materialIdentifier: safeFilters.materialIdentifier ?? "",
      pageNumber: pageIndex + 1,
      itemPerPage: limit,
    };
    // console.log("body api sumary chi tiet: ", body);
    return this.http.post<APIDetailResponse>(url, body).pipe(
      tap((response) =>
        // console.log("API chi tiết trả về:", response)
        console.log(response),
      ),
      catchError((err): Observable<APIDetailResponse> => {
        console.error("Lỗi khi lấy chi tiết summary:", err);
        return of({ inventories: [], totalItems: 0 });
      }),
    );
  }

  public getCachedMaterial(id: string): RawGraphQLMaterial | undefined {
    return this._materialsCache.get(id);
  }
  public cacheMaterial(raw: RawGraphQLMaterial): void {
    this._materialsCache.set(raw.inventoryId.toString(), raw);
  }
  public fetchMaterialById(
    id: string,
  ): Observable<RawGraphQLMaterial | undefined> {
    const url = this.applicationConfigService.getEndpointFor(
      `/api/inventory/${id}`,
    );
    return this.http.get<RawGraphQLMaterial>(url).pipe(
      tap((raw) => {
        if (raw) {
          this._materialsCache.set(raw.inventoryId, raw);
        }
      }),
      catchError((err) => {
        if (err.status === 404) {
          return of(undefined);
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return throwError(() => err);
      }),
    );
  }
  /**
   * Scan Danh sách vật tư / Cập nhật vật tư:
   *  1. Tra inventory theo ReelID = phần trước dấu # đầu tiên của chuỗi scan.
   *  2. Không có → GET {baseInTemApiUrl}/vendor-label-infos/qrcode/{chuỗi scan} (tem NCC)
   *     → tra inventory theo reelId của tem.
   * Không thấy ở cả 2 → item undefined (viaLabel = true nếu có tem NCC nhưng không có trong kho).
   */
  public lookupInventoryByScan(
    rawScan: string,
    lookup: (reelId: string) => Observable<RawGraphQLMaterial | undefined>,
  ): Observable<{
    item: RawGraphQLMaterial | undefined;
    reelId: string;
    viaLabel: boolean;
  }> {
    const raw = (rawScan ?? "").trim();
    const reelId = extractReelIdBeforeHash(raw);
    const first$: Observable<RawGraphQLMaterial | undefined> = reelId
      ? lookup(reelId)
      : of(undefined);
    return first$.pipe(
      switchMap((item) => {
        if (item) {
          return of({ item, reelId, viaLabel: false });
        }
        return this.findVendorLabelReelIds(raw).pipe(
          switchMap((ids) => {
            const labelReel = ids.find(
              (id) => id.toLowerCase() !== reelId.toLowerCase(),
            );
            if (!labelReel) {
              return of({
                item: undefined,
                reelId,
                viaLabel: ids.length > 0,
              });
            }
            return lookup(labelReel).pipe(
              map((found) => ({
                item: found,
                reelId: labelReel,
                viaLabel: true,
              })),
            );
          }),
        );
      }),
    );
  }

  /** ReelID của tem NCC theo nguyên chuỗi QR scan (GET vendor-label-infos/qrcode/{chuỗi}) */
  public findReelIdsByVendorQr(rawScan: string): Observable<string[]> {
    return this.findVendorLabelReelIds((rawScan ?? "").trim());
  }

  public getInventoryScanById(
    materialId: string,
  ): Observable<RawGraphQLMaterial | undefined> {
    const url = this.applicationConfigService.getEndpointFor(
      `/api/inventory/${materialId}`,
    );
    return this.http.get<RawGraphQLMaterial>(url).pipe(
      tap((raw) => {
        if (raw) {
          this.cacheMaterial(raw);
        }
      }),
      catchError((err) => {
        if (err.status === 404) {
          return of(undefined);
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return throwError(() => err);
      }),
    );
  }
  /** Sửa Lot / User data 5 (mã PO) của cuộn đã có trong PanaCIM; null = giữ nguyên */
  public updateInventoryTrace(
    materialIdentifier: string,
    body: { lot: string | null; userData5: string | null; updatedBy: string },
  ): Observable<RawGraphQLMaterial> {
    const url = this.applicationConfigService.getEndpointFor(
      `/api/inventory/${encodeURIComponent(materialIdentifier)}/trace`,
    );
    return this.http.put<RawGraphQLMaterial>(url, body);
  }
  public getInventoryScanByLocation(
    locationName: string,
  ): Observable<RawGraphQLMaterial[]> {
    const url = this.applicationConfigService.getEndpointFor(
      `/api/inventory/scan/${locationName}`,
    );
    return this.http.get<RawGraphQLMaterial[]>(url).pipe(
      tap((list) => list.forEach((raw) => this.cacheMaterial(raw))),
      catchError((err) => {
        if (err.status === 404) {
          return of([]);
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return throwError(() => err);
      }),
    );
  }

  public removeItemFromUpdate(materialId: string): void {
    const newIds = this._selectedIds.value.filter((id) => id !== materialId);
    this._selectedIds.next(newIds);
    sessionStorage.setItem("selectedMaterialIds", JSON.stringify(newIds));
    this.refreshSelectedItems();
  }
  public clearAllSelected(): void {
    this._selectedIds.next([]);
    sessionStorage.removeItem("selectedMaterialIds");
    this.refreshSelectedItems();
  }

  getRequestHistoryDetailsById(
    id: number | null,
  ): Observable<inventory_update_requests_history_detail[]> {
    // console.log("dang goi api history detail");
    if (id === null) {
      console.error(
        "MaterialService (HTTP): Cannot fetch history details with a null ID.",
      );
      return of<inventory_update_requests_history_detail[]>([]);
    }

    const url = `${this.apiRequestHistoryDetail}/${id}`;
    // console.log(
    //   `MaterialService (HTTP): Fetching request history details from ${url}`,
    // );

    return this.http.get<inventory_update_requests_history_detail[]>(url).pipe(
      tap((data) =>
        console.log(
          // `MaterialService (HTTP): History details for request ${id} successfully fetched:`,
          data,
        ),
      ),
      catchError(
        (err): Observable<inventory_update_requests_history_detail[]> => {
          console.error(
            `MaterialService (HTTP): Error fetching request history details for ID ${id}:`,
            err,
          );

          return of<inventory_update_requests_history_detail[]>([]);
        },
      ),
    );
  }

  getRequestHistoryDetailsByRequestCode(
    requestCode: string | null,
  ): Observable<inventory_update_requests_history_detail[]> {
    if (requestCode === null) {
      console.error(
        "MaterialService (HTTP): Cannot fetch history details with a null ID.",
      );
      return of<inventory_update_requests_history_detail[]>([]);
    }

    const url = `${this.apiRequestHistory}/${requestCode}`;
    // console.log(
    //   `MaterialService (HTTP): Fetching request history details from ${url}`,
    // );

    return this.http.get<inventory_update_requests_history_detail[]>(url).pipe(
      tap((data) =>
        console.log(
          // `MaterialService (HTTP): History details for request ${requestCode} successfully fetched:`,
          data,
        ),
      ),
      catchError(
        (err): Observable<inventory_update_requests_history_detail[]> => {
          console.error(
            `MaterialService (HTTP): Error fetching request history details for ID ${requestCode}:`,
            err,
          );

          return of<inventory_update_requests_history_detail[]>([]);
        },
      ),
    );
  }
  public clearAllSelections(): void {
    this._selectedIds.next([]);
    sessionStorage.removeItem("selectedMaterialIds");
    const cleared = this._materialsData.value.map((item) => ({
      ...item,
      checked: false,
      select_update: false,
    }));
    this._materialsData.next(cleared);
  }

  public getDataUpdateRequest(): Observable<inventory_update_requests[]> {
    return this.updateRequestData$.pipe(
      map((requests: any[]) =>
        requests.map((req) => {
          let numericId: number | null = null;
          if (req.id !== null && req.id !== undefined) {
            const parsedId = parseInt(String(req.id), 10);
            if (!isNaN(parsedId)) {
              numericId = parsedId;
            } else {
              console.warn(
                `MaterialService: Failed to parse ID '${req.id}' for requestCode '${req.requestCode}'. ID will be set to null.`,
              );
            }
          }
          return { ...req, id: numericId } as inventory_update_requests;
        }),
      ),
    );
  }

  public getRequestDetailsById(
    id: number | null,
  ): Observable<inventory_update_requests_detail[]> {
    // console.log("dang goi api");
    if (id === null) {
      console.error(
        "MaterialService (HTTP): Cannot fetch request details with a null ID.",
      );
      return of([]);
    }
    const url = `${this.apiRequestDetail}/${id}`;
    // console.log(`MaterialService (HTTP): Fetching request details from ${url}`);

    return this.http.get<inventory_update_requests_detail[]>(url).pipe(
      tap((data) =>
        console.log(
          // `MaterialService (HTTP): Details for request ${id} successfully fetched:`,
          data,
        ),
      ),
      catchError((err) => {
        console.error(
          `MaterialService (HTTP): Error fetching request details for ID ${id}:`,
          err,
        );
        return of([]);
      }),
    );
  }

  public getItemsForUpdate(): Observable<RawGraphQLMaterial[]> {
    return this.materialsData$.pipe(
      map((materials) =>
        materials.filter((material) => material.checked === true),
      ),
    );
  }
  updateCurrentItems(items: any[]): void {
    this.currentItems = items;
  }

  getCurrentItems(): any[] {
    return this.currentItems;
  }
  public removeItemsAfterUpdate(ids: string[]): void {
    ids.forEach((id) => {
      this._materialsCache.delete(id);
    });

    const resetChecked = this._materialsData.value.map((item) =>
      ids.includes(item.inventoryId)
        ? { ...item, checked: false, select_update: false }
        : item,
    );

    const filtered = resetChecked.filter(
      (item) => !ids.includes(item.inventoryId),
    );

    this._materialsData.next(filtered);

    const newSelectedItems = this._selectedItems.value.filter(
      (item) => !ids.includes(item.inventoryId),
    );

    const newSelectedIds = newSelectedItems.map((i) => i.inventoryId);

    this._selectedItems.next(newSelectedItems);
    this._selectedIds.next(newSelectedIds);

    sessionStorage.setItem(
      "selectedMaterials",
      JSON.stringify(newSelectedItems),
    );
    sessionStorage.setItem(
      "selectedMaterialIds",
      JSON.stringify(newSelectedIds),
    );
  }

  public getData(): Observable<RawGraphQLMaterial[]> {
    return this.materialsData$;
  }

  public getSelectedIds(): Observable<string[]> {
    return this._selectedIds.asObservable();
  }

  public addItem(item: RawGraphQLMaterial): void {
    const currentData = this._materialsData.value;
    this._materialsData.next([...currentData, item]);
  }
  public cachePage(items: RawGraphQLMaterial[]): void {
    items.forEach((i) => this._materialsCache.set(i.inventoryId, i));
    // console.log("[Service] cachePage → cache size:", this._materialsCache.size);
  }

  public removeItem(inventoryIdToRemove: string): void {
    const filteredData = this._materialsData.value.filter(
      (item) => item.inventoryId !== inventoryIdToRemove,
    );
    this._materialsData.next(filteredData);
    const currentSelectedIds = this._selectedIds.value;
    if (currentSelectedIds.includes(inventoryIdToRemove)) {
      const newSelectedIds = currentSelectedIds.filter(
        (selectedId) => selectedId !== inventoryIdToRemove,
      );
      this._selectedIds.next(newSelectedIds);
      sessionStorage.setItem(
        "selectedMaterialIds",
        JSON.stringify(newSelectedIds),
      );
    }
  }
  generateRequestCode(): string {
    const now = new Date();
    // eslint-disable-next-line @typescript-eslint/explicit-function-return-type
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
      "REQ-" +
      now.getFullYear() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      pad(now.getHours()) +
      pad(now.getMinutes())
    );
  }
  //  tạo dữ liệu gửi rq update
  public postInventoryUpdateRequest(
    dialogData: {
      updatedItems: MaterialItem[];
      selectedWarehouse?: string | null;
      approvers: string[];
    },
    currentUser: string,
  ): Observable<any> {
    const requestCode = this.generateRequestCode();
    const currentTime = new Date().toISOString();
    const requestHeader: inventory_update_requests = {
      id: null,
      requestCode: requestCode,
      createdTime: currentTime,
      updatedTime: currentTime,
      requestedBy: currentUser,
      reqApprover: dialogData.approvers ? dialogData.approvers.join(", ") : "",
      approvedBy: dialogData.approvers ? dialogData.approvers.join(", ") : "",
      status: "PENDING",
    };
    const requestDetails: inventory_update_requests_detail[] =
      dialogData.updatedItems.map((item) => {
        const finalLocationId =
          dialogData.selectedWarehouse ??
          item.selectedWarehouse?.value ??
          item.locationId ??
          "";

        return {
          id: null,
          materialId: item.materialIdentifier,
          updatedBy: currentUser,
          createdTime: currentTime,
          updatedTime: currentTime,
          productCode: item.partNumber,
          productName: item.partNumber,
          quantity: String(item.quantity),
          quantityChange: String(item.quantityChange),
          type: item.extendExpiration ? "EXTEND" : "MOVE",
          locationId: finalLocationId,
          locationName:
            item.locationName ??
            item.locationFullName ??
            item.selectedWarehouse?.name ??
            "",
          status: item.calculatedStatus,
          requestId: null,
          expiredTime: item.expirationDate ? String(item.expirationDate) : "",
        };
      });

    const payload: UpdateRequestInfo = {
      request: requestHeader,
      detail: requestDetails,
    };
    // console.log("Payload gửi lên:", payload);
    const headers = new HttpHeaders({
      "Content-Type": "application/json",
    });
    return this.http
      .post(this.apiUrl_post_request_update, payload, { headers })
      .pipe(
        tap(() => {
          // console.log(
          //   "MaterialService: Inventory update request successful. Refreshing materials data.",
          // );

          this.clearSearchResultCache();
          this.fetchMaterialsData(
            1,
            this.defaultPageSize,
            // true,
          );
          this.fetchAllInventoryUpdateRequests();
        }),
      );
  }

  // gửi dữ liệu update vào db
  public postApproveInventoryUpdate(
    parentRequestId: number | null,
    dialogData: {
      updatedItems: inventory_update_requests_detail[];
      selectedWarehouse?: RawGraphQLLocation | string | null;
      approvers: string[];
    },
    currentUser: string,
  ): Observable<any> {
    const payload = this.buildApprovedUpdatePayload(
      parentRequestId,
      dialogData.updatedItems,
      dialogData.approvers,
      currentUser,
    );

    // console.log("Payload approve gửi lên:", payload);

    const headers = new HttpHeaders({ "Content-Type": "application/json" });
    return this.http.post(this.apiUrl_post_update, payload, { headers }).pipe(
      tap(() => {
        // console.log(
        //   "MaterialService: Approve inventory update successful. Refreshing materials data.",
        // );
        this.clearSearchResultCache();
        this.fetchMaterialsData(1, this.defaultPageSize);
        this.fetchAllInventoryUpdateRequests();
      }),
    );
  }

  /**
   * Gửi cập nhật tồn kho tự phê duyệt (cùng payload / API với dialog cập nhật vật tư)
   * nhưng không tải lại dữ liệu màn danh sách vật tư — dùng cho màn khác (vd scan pallet).
   */
  public postAutoApprovedUpdate(
    items: inventory_update_requests_detail[],
    currentUser: string,
  ): Observable<unknown> {
    const payload = this.buildApprovedUpdatePayload(
      null,
      items,
      [currentUser],
      currentUser,
    );
    const headers = new HttpHeaders({ "Content-Type": "application/json" });
    return this.http.post(this.apiUrl_post_update, payload, { headers });
  }

  // Lưu dữ liệu vào Dexie (cache version được gắn trong WarehouseCacheService.saveAll)
  async cacheLocations(data: RawGraphQLLocation[]): Promise<void> {
    try {
      await this.warehouseCache.saveAll(
        data.map((loc) => ({
          locationId: loc.id,
          locationName: loc.locationName,
          locationFullName: loc.locationFullName,
        })),
      );
    } catch (err) {
      console.error(err);
    }
  }

  /**
   * Đồng bộ IndexedDB theo WAREHOUSE_CACHE_VERSION.
   * Không hydrate 90k bản ghi vào memory Angular — autocomplete tìm thẳng IndexedDB.
   */
  public async initLocations(): Promise<void> {
    if (this.isLocationLoaded) {
      return;
    }
    if (this.locationInitPromise) {
      return this.locationInitPromise;
    }

    this.locationInitPromise = (async () => {
      this.isFetchingLocations = true;
      try {
        await this.warehouseCache.ensureSynced();
        this.isLocationLoaded = true;
      } catch (err) {
        console.error(err);
      } finally {
        this.isFetchingLocations = false;
      }
    })().finally(() => {
      this.locationInitPromise = null;
    });
    return this.locationInitPromise;
  }

  /** Force tải lại full location vào IndexedDB (vd. nút refresh). */
  public async fetchLocations(): Promise<void> {
    this.isFetchingLocations = true;
    try {
      await this.warehouseCache.ensureSynced(true);
      this.isLocationLoaded = true;
    } catch (err) {
      console.error(err);
    } finally {
      this.isFetchingLocations = false;
    }
  }

  // Từ chối cập nhật vào db
  public postRejectInventoryUpdate(
    parentRequestId: number | null,
    dialogData: {
      updatedItems: inventory_update_requests_detail[];
      selectedWarehouse?: RawGraphQLLocation | string | null;
      approvers: string[];
    },
    currentUser: string,
  ): Observable<any> {
    const requestCode = this.generateRequestCode();
    const currentTime = new Date().toISOString();
    const requestHeader: inventory_update_requests = {
      id: parentRequestId,
      requestCode: requestCode,
      createdTime: currentTime,
      updatedTime: currentTime,
      requestedBy: currentUser,
      reqApprover: dialogData.approvers ? dialogData.approvers.join(", ") : "",
      approvedBy: currentUser,
      status: "REJECT",
      // approve | reject
    };
    const requestDetails: inventory_update_requests_detail[] =
      dialogData.updatedItems.map((item) => {
        const finalLocationName = item.locationName ?? "";
        return {
          id: item.id,
          materialId: String(item.materialId ?? ""),
          updatedBy: currentUser,
          createdTime: currentTime,
          updatedTime: currentTime,
          productCode: item.productCode,
          productName: item.productName,
          quantity: String(item.quantity),
          type: item.type,
          locationId: item.locationId ?? "",
          locationName: finalLocationName,
          status: "REJECT",
          requestId: null,
          quantityChange: String(item.quantityChange),
          expiredTime: item.expiredTime || "",
        };
      });
    const payload: UpdateInfo = {
      request: requestHeader,
      detail: requestDetails,
    };
    const headers = new HttpHeaders({
      "Content-Type": "application/json",
    });
    return this.http.post(this.apiUrl_post_update, payload, { headers }).pipe(
      tap(() => {
        // console.log(
        //   "MaterialService: Reject inventory update successful. Refreshing materials data.",
        // );
        this.clearSearchResultCache();
        this.fetchMaterialsData(
          1,
          this.defaultPageSize,
          // true,
        );
        this.fetchAllInventoryUpdateRequests();
      }),
    );
  }
  getApprovers(): Observable<UserSummary[]> {
    if (this.approverCache) {
      return of(this.approverCache);
    }

    return this.authServer.getToken().pipe(
      switchMap((token) => {
        const headers = new HttpHeaders().set(
          "Authorization",
          `Bearer ${token}`,
        );
        return this.http.get<UserSummary[]>(this.apiGetApprovers, { headers });
      }),
      map((raw) => raw.map((u) => ({ username: u.username }))),
      tap((list) => {
        this.approverCache = list;
        // console.log("Approvers cached:", list);
      }),
      catchError((err) => {
        if (err.status === 403 || err.status === 401) {
          console.warn("Token không đủ quyền truy cập Keycloak admin API");
        }
        console.error("Fetch approvers error:", err);
        return of([]);
      }),
    );
  }

  // history
  getMaterialHistoryByRange(body: {
    startTime: string;
    endTime: string;
  }): Observable<any> {
    return this.http.post(this.apiRequestHistory, body);
  }

  // #region Private methods
  private refreshSelectedItems(): void {
    const items = this._selectedIds.value
      .map((id) => this._materialsCache.get(id))
      .filter((i): i is RawGraphQLMaterial => !!i);
    // console.log("[Service] refreshSelectedItems →", items);
    this._selectedItems.next(items);
  }

  private applySelectionFlags(
    raws: RawGraphQLMaterial[],
    selectedIds: string[],
  ): RawGraphQLMaterial[] {
    const set = new Set(selectedIds);
    return raws.map((m) => ({
      ...m,
      checked: set.has(m.inventoryId),
      select_update: set.has(m.inventoryId),
    }));
  }

  private loadSelectedIds(): void {
    const savedIds = sessionStorage.getItem("selectedMaterialIds");
    if (savedIds) {
      this._selectedIds.next(JSON.parse(savedIds));
    }
  }

  private enrichLocationInventoryRows(
    rows: WarehouseLocationInventoryRow[],
  ): Observable<WarehouseLocationInventoryRow[]> {
    if (!rows.length) {
      return of([]);
    }

    const baseRows = rows.map((row) => {
      const itemCode = this.extractItemCodeFromUserData4(row.userData4);
      return {
        ...row,
        itemCode: itemCode ?? undefined,
      };
    });

    const itemCodes = [
      ...new Set(
        baseRows
          .map((r) => r.itemCode)
          .filter((code): code is string => !!code),
      ),
    ];

    const uncachedCodes = itemCodes.filter(
      (code) => !this._itemNameCache.has(code),
    );

    const apply = (): WarehouseLocationInventoryRow[] =>
      baseRows.map((row) => {
        const code = row.itemCode;
        const cachedName = code ? this._itemNameCache.get(code) : undefined;
        const cachedGroup = code ? this._groupNameCache.get(code) : undefined;
        return {
          ...row,
          materialName: cachedName ?? row.materialName ?? "",
          materialType: cachedGroup ?? row.materialType ?? "",
        };
      });

    if (uncachedCodes.length === 0) {
      return of(apply());
    }

    return forkJoin(
      uncachedCodes.map((code) =>
        this.getItemDataByItemCode(code).pipe(
          catchError(() => {
            this._itemNameCache.set(code, "");
            this._groupNameCache.set(code, "");
            return of(null);
          }),
        ),
      ),
    ).pipe(map(() => apply()));
  }

  private applyItemNamesToMaterials(
    materials: RawGraphQLMaterial[],
  ): RawGraphQLMaterial[] {
    return materials.map((m) => {
      const code = this.extractItemCodeFromUserData4(m.userData4);
      const cached = code ? this._itemNameCache.get(code) : undefined;
      return {
        ...m,
        itemName:
          cached ??
          m.itemName ??
          (m as { materialName?: string }).materialName ??
          "",
      };
    });
  }

  private mapRawToMaterial(
    raw: RawGraphQLMaterial,
    selectedIds: string[],
  ): RawGraphQLMaterial {
    const locationName = raw.locationName || raw.locationFullName || "Unknown";
    const materialName = (raw as { materialName?: string }).materialName;

    return {
      ...raw,
      checked: selectedIds.includes(raw.inventoryId),
      select_update: false,
      locationName,
      // Hiện tên DB ngay; SAP name sẽ được enrich bổ sung sau
      itemName: raw.itemName ?? materialName ?? "",
    };
  }

  private buildSearchCacheKey(body: Record<string, unknown>): string {
    const keys = Object.keys(body).sort();
    const normalized: Record<string, unknown> = {};
    keys.forEach((k) => {
      const v = body[k];
      normalized[k] = v ?? null;
    });
    return JSON.stringify(normalized);
  }

  private putSearchResultCache(
    key: string,
    response: ApiMaterialResponse,
  ): void {
    const entry: ApiMaterialResponse = {
      totalItems: response.totalItems,
      inventories: (response.inventories ?? []).map(
        (row): RawGraphQLMaterial => ({ ...row }),
      ),
    };
    if (this.searchResultCache.has(key)) {
      this.searchResultCache.delete(key);
    }
    this.searchResultCache.set(key, entry);
    while (this.searchResultCache.size > this.SEARCH_CACHE_MAX_ENTRIES) {
      const oldest = this.searchResultCache.keys().next().value;
      if (oldest === undefined) {
        break;
      }
      this.searchResultCache.delete(oldest);
    }
  }

  private applyMaterialsResponse(response: ApiMaterialResponse): void {
    this.cachePage(response.inventories);
    this.updatePageData(response.inventories);
    if (response?.inventories) {
      this._totalCount.next(response.totalItems);
      this.refreshSelectedItems();
      const mappedData = response.inventories
        .filter((item) => !this._updatedInventoryIds.has(item.inventoryId))
        .map((rawItem) =>
          this.mapRawToMaterial(rawItem, this._selectedIds.value),
        );
      this._materialsData.next(mappedData);
    }
  }

  private saveExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: this.fileType });
    FileSaver.saveAs(data, fileName + this.fileExtension);
  }

  // #endregion

  /** Payload request + detail trạng thái APPROVE (dùng chung cho tự phê duyệt) */
  private buildApprovedUpdatePayload(
    parentRequestId: number | null,
    updatedItems: inventory_update_requests_detail[],
    approvers: string[],
    currentUser: string,
  ): UpdateInfo {
    const requestCode = this.generateRequestCode();
    const currentTime = new Date().toISOString();
    const requestHeader: inventory_update_requests = {
      id: parentRequestId,
      requestCode,
      createdTime: currentTime,
      updatedTime: currentTime,
      requestedBy: currentUser,
      reqApprover: approvers.join(", "),
      approvedBy: currentUser,
      status: "APPROVE",
    };

    const requestDetails: inventory_update_requests_detail[] = updatedItems.map(
      (item) => {
        // Ưu tiên tên kho từ item.locationName
        const finalLocationName = item.locationName ?? "";

        return {
          id: item.id,
          materialId: String(item.materialId ?? ""),
          updatedBy: currentUser,
          createdTime: currentTime,
          updatedTime: currentTime,
          productCode: item.productCode,
          productName: item.productName,
          quantity: String(item.quantity),
          type: item.type,
          locationId: item.locationId ?? "",
          locationName: finalLocationName,
          status: item.status,
          requestId: null,
          quantityChange: String(item.quantityChange),
          expiredTime: item.expiredTime || "",
        };
      },
    );

    return { request: requestHeader, detail: requestDetails };
  }

  /** Tem NCC theo nguyên chuỗi QR — GET /vendor-label-infos/qrcode/{qr} → các reelId (lỗi → rỗng) */
  private findVendorLabelReelIds(rawScan: string): Observable<string[]> {
    if (!rawScan) {
      return of([]);
    }
    return this.http
      .get<Array<{
        reelId?: string | null;
      } | null> | null>(
        `${environment.baseInTemApiUrl}/vendor-label-infos/qrcode/${encodeURIComponent(rawScan)}`,
      )
      .pipe(
        map((list) => [
          ...new Set(
            (list ?? [])
              .map((x) => (x?.reelId ?? "").trim())
              .filter((id) => !!id),
          ),
        ]),
        catchError(() => of([] as string[])),
      );
  }
}

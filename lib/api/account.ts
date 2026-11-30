const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface AccountApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export interface AccountProfileSummary {
  userId?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}

export interface AccountRecentOrderSummary {
  orderId: number;
  orderNumber: string;
  orderDate?: string;
  orderStatus?: string;
  active?: boolean;
  itemCount?: number;
  totalPrice?: number;
  currency?: string;
}

export interface AccountAddressSummary {
  id: number;
  title?: string;
  kind?: string;
  recipientName?: string;
  phoneNumber?: string;
  city?: string;
  region?: string;
  street?: string;
  postalCode?: string;
  defaultAddress?: boolean;
}

export interface AccountQuickStats {
  totalOrders?: number;
  activeWishlistItems?: number;
  savedAddresses?: number;
  links?: { label?: string; path?: string }[];
}

export interface AccountOverviewData {
  profile?: AccountProfileSummary;
  recentOrders?: AccountRecentOrderSummary[];
  defaultAddress?: AccountAddressSummary | null;
  stats?: AccountQuickStats;
}

export interface UserOrderLine {
  productId: number;
  productName?: string;
  color?: string;
  size?: string;
  goldKarat?: string;
  quantity?: number;
  lineTotal?: number;
  imageUrl?: string;
}

export interface UserOrderSummary {
  orderId: number;
  orderNumber: string;
  orderDate?: string;
  status?: string;
  statusLabel?: string;
  fulfillmentType?: string;
  shippingMethodCode?: string;
  shippingMethodName?: string;
  boutiqueName?: string;
  deliveryAddress?: string;
  subtotal?: number;
  discount?: number;
  deliveryFee?: number;
  total?: number;
  couponCode?: string;
  itemCount?: number;
  cancellable?: boolean;
  items?: UserOrderLine[];
}

export interface UserOrderHistoryData {
  total?: number;
  orders?: UserOrderSummary[];
}

export interface WishlistItemDto {
  id: number;
  productId: number;
  productName?: string;
  color?: string;
  size?: string;
  goldKarat?: string;
  addedAt?: string;
}

export interface WishlistData {
  count: number;
  items: WishlistItemDto[];
}

export interface FollowedBrandDto {
  id?: number;
  brandId: number;
  name: string;
  slug?: string;
  logoUrl?: string;
  country?: string;
  featured?: boolean;
  active?: boolean;
  followedAt?: string;
}

export interface FollowedBrandsData {
  brands?: FollowedBrandDto[];
  count?: number;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
}

export interface SecuritySessionDto {
  id?: number | string;
  sessionId?: string;
  device?: string;
  deviceName?: string;
  browser?: string;
  ipAddress?: string;
  location?: string;
  current?: boolean;
  lastActiveAt?: string;
}

export interface LocalizationPreferenceData {
  country?: string;
  language?: string;
  currency?: string;
  currencySymbol?: string;
  fractionDigits?: number;
  symbolPosition?: string;
  rateFromAzn?: number;
  guest?: boolean;
}

async function fetchUserJson<T>(
  path: string,
  token?: string
): Promise<AccountApiResult<T>> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${USER_API}${path}`, {
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        errMsg = errJson.message || errJson.error || errMsg;
      } catch {}
      return { ok: false, status: res.status, error: errMsg };
    }

    const json = await res.json();
    // Handle both direct payloads and ApiResponse<T> wrappers
    const data =
      json && typeof json === "object" && "data" in json && "success" in json
        ? (json.data as T)
        : (json as T);

    return { ok: true, status: res.status, data };
  } catch (err) {
    console.error(`Account API error (${path}):`, err);
    return { ok: false, status: 0, error: "Network error" };
  }
}

export function fetchAccountOverviewApi(token: string) {
  return fetchUserJson<AccountOverviewData>("/api/v1/account/overview", token);
}

export function fetchUserOrdersApi(token: string) {
  return fetchUserJson<UserOrderHistoryData>("/api/v1/user/orders", token);
}

export function fetchUserWishlistApi(token: string) {
  return fetchUserJson<WishlistData>("/api/v1/wishlist", token);
}

export function fetchFollowedBrandsApi(token: string) {
  return fetchUserJson<FollowedBrandsData>("/api/v1/account/followed-brands", token);
}

export function followBrandApi(token: string, brandId: number | string) {
  return mutateUserJson<FollowedBrandDto>(
    `/api/v1/account/followed-brands/${encodeURIComponent(String(brandId))}`,
    "POST",
    token
  );
}

export function unfollowBrandApi(token: string, brandId: number | string) {
  return mutateUserJson<void>(
    `/api/v1/account/followed-brands/${encodeURIComponent(String(brandId))}`,
    "DELETE",
    token
  );
}

export interface BackendBrandDto {
  id: number;
  name: string;
  slug: string;
  logoUrl?: string;
  country?: string;
  featured?: boolean;
}

export async function fetchAllBrandsApi(): Promise<BackendBrandDto[]> {
  try {
    const res = await fetch("/api/brands", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    const groups = Array.isArray(data?.groups) ? data.groups : [];
    return groups.flatMap((g: any) => (Array.isArray(g.brands) ? g.brands : []));
  } catch (err) {
    console.error("fetchAllBrandsApi error:", err);
    return [];
  }
}

export interface BrandDetailDto {
  id: number;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  country?: string;
  foundedYear?: number | null;
  featured?: boolean;
  masterJeweler?: string | null;
  exclusiveProducts?: any[];
  collection?: any[];
}

export interface BrandProductsPageDto {
  brandId: number;
  name: string;
  products: any[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
  sort?: string;
}

export function fetchBrandBySlugApi(slug: string) {
  return fetchUserJson<BrandDetailDto>(`/api/v1/brands/${encodeURIComponent(slug)}`);
}

export function fetchBrandProductsApi(brandId: number | string) {
  return fetchUserJson<BrandProductsPageDto>(`/api/v1/brands/${encodeURIComponent(String(brandId))}/products`);
}

export function fetchBrandExclusiveProductsApi(brandId: number | string) {
  return fetchUserJson<BrandProductsPageDto>(
    `/api/v1/brands/${encodeURIComponent(String(brandId))}/exclusive-products`
  );
}

export function fetchSecuritySessionsApi(token: string) {
  return fetchUserJson<SecuritySessionDto[]>("/api/v1/account/security/sessions", token);
}

export function fetchLocalizationPreferencesApi(token?: string) {
  return fetchUserJson<LocalizationPreferenceData>("/api/v1/user/preferences/localization", token);
}

// ── Addresses (/api/v1/account/addresses) ─────────────────────────────────────

export interface AccountAddressDto {
  id: number;
  addressType?: "HOME" | "OFFICE";
  city?: string;
  district?: string;
  street?: string;
  building?: string;
  apartment?: string;
  deliveryNotes?: string;
  defaultAddress?: boolean;
}

export interface AccountAddressPayload {
  addressType: "HOME" | "OFFICE";
  city: string;
  district: string;
  street: string;
  building: string;
  apartment?: string;
  deliveryNotes?: string;
  defaultAddress?: boolean;
}

async function mutateUserJson<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  token: string,
  body?: unknown
): Promise<AccountApiResult<T>> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${USER_API}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        errMsg = errJson.message || errJson.error || errMsg;
      } catch {}
      return { ok: false, status: res.status, error: errMsg };
    }

    if (res.status === 204) {
      return { ok: true, status: res.status };
    }

    const text = await res.text();
    if (!text) return { ok: true, status: res.status };

    const json = JSON.parse(text);
    const data =
      json && typeof json === "object" && "data" in json && "success" in json
        ? (json.data as T)
        : (json as T);

    return { ok: true, status: res.status, data };
  } catch (err) {
    console.error(`Account API error (${method} ${path}):`, err);
    return { ok: false, status: 0, error: "Network error" };
  }
}

export function fetchAccountAddressesApi(token: string) {
  return fetchUserJson<AccountAddressDto[]>("/api/v1/account/addresses", token);
}

export function createAccountAddressApi(token: string, payload: AccountAddressPayload) {
  return mutateUserJson<AccountAddressDto>("/api/v1/account/addresses", "POST", token, payload);
}

export function updateAccountAddressApi(
  token: string,
  id: string | number,
  payload: AccountAddressPayload
) {
  return mutateUserJson<AccountAddressDto>(`/api/v1/account/addresses/${id}`, "PUT", token, payload);
}

export function deleteAccountAddressApi(token: string, id: string | number) {
  return mutateUserJson<void>(`/api/v1/account/addresses/${id}`, "DELETE", token);
}

export function setDefaultAccountAddressApi(token: string, id: string | number) {
  return mutateUserJson<AccountAddressDto>(`/api/v1/account/addresses/${id}/default`, "PATCH", token);
}

// ── Profile, Localization & Notifications ─────────────────────────────────────

export interface UserUpdatePayload {
  fullName: string;
  email?: string;
  phoneNumber?: string;
  gender?: "MALE" | "FEMALE" | "UNISEX";
}

export async function updateUserProfileApi(
  token: string,
  payload: UserUpdatePayload
): Promise<AccountApiResult<{ accessToken?: string; refreshToken?: string }>> {
  try {
    const formData = new FormData();
    formData.append(
      "request",
      new Blob([JSON.stringify(payload)], { type: "application/json" })
    );

    const res = await fetch(`${USER_API}/api/v1/user/update`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        errMsg = errJson.message || errJson.error || errMsg;
      } catch {}
      return { ok: false, status: res.status, error: errMsg };
    }

    const data = await res.json().catch(() => ({}));
    return { ok: true, status: res.status, data };
  } catch (err) {
    console.error("updateUserProfileApi error:", err);
    return { ok: false, status: 0, error: "Network error" };
  }
}

export interface LocalizationPreferencePayload {
  country: string;
  language: string;
  currency: string;
}

export function updateLocalizationPreferencesApi(
  token: string,
  payload: LocalizationPreferencePayload
) {
  return mutateUserJson<LocalizationPreferenceData>(
    "/api/v1/user/preferences/localization",
    "POST",
    token,
    payload
  );
}

export interface NotificationChannelDto {
  orderUpdates?: boolean;
  marketing?: boolean;
}

export interface AccountNotificationsDto {
  sms?: NotificationChannelDto;
  email?: NotificationChannelDto;
  whatsapp?: NotificationChannelDto;
  updatedAt?: string;
}

export function fetchAccountNotificationsApi(token: string) {
  return fetchUserJson<AccountNotificationsDto>("/api/v1/account/notifications", token);
}

export function updateAccountNotificationsApi(
  token: string,
  payload: {
    sms?: NotificationChannelDto;
    email?: NotificationChannelDto;
    whatsapp?: NotificationChannelDto;
  }
) {
  return mutateUserJson<AccountNotificationsDto>(
    "/api/v1/account/notifications",
    "PUT",
    token,
    payload
  );
}

// ── Order Details & Live Tracking ─────────────────────────────────────────────

export interface OrderTrackingStageDto {
  code?: string;
  label?: string;
  completed?: boolean;
  current?: boolean;
}

export interface OrderTrackingEventDto {
  stage?: string;
  label?: string;
  occurredOn?: string;
  note?: string;
}

export interface BuyerShipmentTrackingDto {
  sellerOrderId?: number;
  carrierName?: string;
  carrierService?: string;
  trackingNumber?: string;
  shippedAt?: string;
  exceptionKind?: string;
}

export interface LiveOrderTrackingDto {
  orderId?: number;
  orderNumber?: string;
  trackingCode?: string;
  carrierName?: string;
  currentStage?: string;
  currentLabel?: string;
  stages?: OrderTrackingStageDto[];
  history?: OrderTrackingEventDto[];
  shipments?: BuyerShipmentTrackingDto[];
  shipmentException?: string;
  orderHold?: boolean;
}

export function fetchOrderByIdApi(token: string, id: string | number) {
  return fetchUserJson<Record<string, any>>(`/api/v1/orders/${encodeURIComponent(String(id))}`, token);
}

export function fetchOrderTrackingApi(token: string, id: string | number) {
  return fetchUserJson<LiveOrderTrackingDto>(
    `/api/v1/orders/${encodeURIComponent(String(id))}/tracking`,
    token
  );
}


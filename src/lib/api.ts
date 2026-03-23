// src/lib/api.ts
// AQERA API client for the web dashboard.

import { getToken } from './auth';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type AuthRole = 'USER' | 'BRAND' | 'ADMIN';

export type AuthUser = {
  id: number;
  email: string;
  name?: string;
  role?: AuthRole | string;
  balanceCents?: number;
  createdAt?: string;
  mustChangePassword?: boolean;
};

type ApiErrorPayload = {
  statusCode?: number;
  message?: string | string[];
  error?: string;
};

export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL as string | undefined) ??
  'http://192.168.1.187:3000';

function normalizeBaseUrl(url: string) {
  return url.replace(/\/+$/, '');
}

/** Build full image URL for logo/cover (API may return path or full URL). */
export function imageUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const base = normalizeBaseUrl(API_BASE_URL);
  if (url.startsWith('http://') || url.startsWith('https://')) {
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
      try {
        const pathPart = new URL(url).pathname;
        return `${base}${pathPart}`;
      } catch {
        return url;
      }
    }
    return url;
  }
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

function normalizeErrorMessage(status: number, payload: ApiErrorPayload | null, fallback: string) {
  const msg = payload?.message;
  const message = Array.isArray(msg) ? msg.join('\n') : msg;
  if (message && typeof message === 'string') return message;
  if (payload?.error && typeof payload.error === 'string') return payload.error;
  // Make 5xx less ugly in the UI
  if (status >= 500) return 'Erreur serveur. Réessaie dans un instant.';
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  opts?: {
    method?: HttpMethod;
    body?: any;
    headers?: Record<string, string>;
    auth?: boolean;
  },
): Promise<T> {
  const method = opts?.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(opts?.headers ?? {}),
  };

  const isJsonBody = opts?.body !== undefined && opts?.body !== null;
  if (isJsonBody) headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';

  if (opts?.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  if (typeof window !== 'undefined' && window.location?.pathname?.startsWith('/admin')) {
    headers['x-aqera-source'] = 'web_admin';
  } else {
    headers['x-aqera-source'] = 'web_brand';
  }

  const base = normalizeBaseUrl(API_BASE_URL);
  const url = `${base}${path.startsWith('/') ? '' : '/'}${path}`;

  const res = await fetch(url, {
    method,
    headers,
    body: isJsonBody ? JSON.stringify(opts?.body) : undefined,
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text ? { message: text } : null;
  }

  if (!res.ok) {
    const payload = (data ?? null) as ApiErrorPayload | null;
    const message = normalizeErrorMessage(res.status, payload, `HTTP ${res.status}`);
    const err = new Error(message);
    (err as any).status = res.status;
    (err as any).payload = payload;
    throw err;
  }

  if (data === null && method === 'POST' && path.includes('/auth/login')) {
    throw new Error(
      `Le backend a répondu 200 mais sans corps JSON. Vérifiez que l’API Nest tourne bien sur ${base} (et non Next.js).`,
    );
  }

  return data as T;
}

// ----------------------- AUTH -----------------------

export async function login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://192.168.1.187:3000';
  // Align with backend + mobile app: trim + lowercase (avoids "Admin@..." vs seeded "admin@...").
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const raw = await apiFetch<{ token?: string; user?: AuthUser; data?: { token?: string; user?: AuthUser } }>(`/auth/login`, {
    method: 'POST',
    body: { email: normalizedEmail, password },
    auth: false,
  });
  const token = raw?.token ?? raw?.data?.token;
  const user = raw?.user ?? raw?.data?.user;
  if (user && token) {
    return { token, user };
  }
  throw new Error(
    `Réponse API invalide (utilisateur manquant). Vérifiez que le backend Nest tourne bien sur ${base} et que POST /auth/login renvoie { token, user }.`,
  );
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return apiFetch<{ success: boolean; message: string; user?: AuthUser }>(`/auth/change-password`, {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

// ----------------------- BRAND APPLICATION (PUBLIC) -----------------------

export type BrandApplicationPayload = {
  email: string;
  businessName: string;
  contactName?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  country?: string;
  website?: string;
  instagram?: string;
  category?: string;
  description?: string;
  /** Budget initial souhaité en centimes (ex: 5000 = 50$) */
  initialBudgetCents?: number;
};

export type BrandApplicationResponse = {
  success: boolean;
  message: string;
  requestId?: number;
};

// Public endpoint (no auth)
export async function applyAsBrand(payload: BrandApplicationPayload) {
  return apiFetch<BrandApplicationResponse>(`/brands/apply`, {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export type AgencyApplicationPayload = {
  email: string;
  agencyName: string;
  contactName?: string;
  phone?: string;
  website?: string;
  instagram?: string;
  city?: string;
  province?: string;
  country?: string;
  description?: string;
};

export type AgencyApplicationResponse = {
  success: boolean;
  message: string;
  requestId?: number;
};

// Public endpoint (no auth)
export async function applyAsAgency(payload: AgencyApplicationPayload) {
  return apiFetch<AgencyApplicationResponse>(`/agency-applications`, {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export async function register(email: string, password: string, name?: string) {
  return apiFetch<{ token: string; user: AuthUser }>(`/auth/register`, {
    method: 'POST',
    body: { email, password, name },
    auth: false,
  });
}

// ----------------------- WALLET -----------------------

export async function getWalletBalance() {
  return apiFetch<{ balanceCents: number }>(`/wallet/balance`);
}

// ----------------------- GIFTCARDS -----------------------

export type BrandMini = {
  id: number;
  name: string;
  slug?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  website?: string | null;
};

export type GiftCardItem = {
  id: number;
  valueCents: number;
  createdAt?: string;

  brand?: BrandMini | null;
  brandName?: string;

  brandSlug?: string | null;
  brandCoverUrl?: string | null;
};

export type GiftCardPurchaseItem = {
  id: number;
  status: 'ACTIVE' | 'USED' | 'CANCELED' | 'REFUNDED' | string;
  code: string;
  purchasedAt: string;
  usedAt?: string | null;
  giftCard: GiftCardItem;
};

export async function getMyPurchases(status?: 'ACTIVE' | 'USED') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<{ purchases: GiftCardPurchaseItem[] }>(`/giftcards/my-purchases${qs}`);
}

export async function redeemGiftCardByCode(code: string) {
  return apiFetch<any>(`/giftcards/redeem`, { method: 'POST', body: { code } });
}

// ----------------------- ADMIN -----------------------

export type AdminAttemptItem = {
  id: number;
  userId: number;
  missionId: number;
  status: string;
  createdAt: string;
  reviewedAt: string | null;
  user?: { id: number; email: string; name: string };
  mission?: {
    id: number;
    title: string;
    description: string;
    actionUrl: string;
    brand?: { id: number; name: string };
    missionType?: { code: string; label: string; userRewardCents: number };
  };
};

export async function adminListAttempts(status: string = 'PENDING') {
  return apiFetch<{ attempts: AdminAttemptItem[] }>(`/admin/attempts?status=${encodeURIComponent(status)}`);
}

// ----------------------- ADMIN: STATS (KPIs) -----------------------

export type AdminStatsResponse = {
  users: { total: number; active7d: number; active30d: number };
  attempts: { PENDING: number; APPROVED: number; REJECTED: number };
  cashback: { distributedCents: number; spentCents: number };
  giftCardPurchases: { ACTIVE: number; USED: number };
  topBrands: { brandId: number; brandName: string; missionsCount: number }[];
  topMissions: { missionId: number; title: string; brandName: string; attemptsCount: number }[];
};

export async function adminGetStats() {
  return apiFetch<AdminStatsResponse>('/admin/stats');
}

export async function adminApproveAttempt(attemptId: number) {
  return apiFetch<any>(`/admin/attempts/${attemptId}/approve`, { method: 'POST' });
}

export async function adminRejectAttempt(attemptId: number) {
  return apiFetch<any>(`/admin/attempts/${attemptId}/reject`, { method: 'POST' });
}

// ----------------------- ADMIN: MISSIONS À APPROUVER -----------------------

export type AdminMissionItem = {
  id: number;
  title: string;
  description: string;
  actionUrl: string;
  status: string;
  quantityTotal: number;
  quantityRemaining: number;
  createdAt: string;
  brand: { id: number; name: string; logoUrl?: string | null } | null;
  missionType: { id: number; code: string; label: string; userRewardCents: number; brandCostCents: number } | null;
};

export async function adminListMissions(status: string = 'PENDING_APPROVAL') {
  return apiFetch<{ missions: AdminMissionItem[] }>(`/admin/missions?status=${encodeURIComponent(status)}`);
}

export async function adminApproveMission(missionId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/missions/${missionId}/approve`, { method: 'POST' });
}

export async function adminRejectMission(missionId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/missions/${missionId}/reject`, { method: 'POST' });
}

// ----------------------- ADMIN: Comptes marque (suspendre / supprimer) -----------------------

export type AdminBrandItem = {
  id: number;
  name: string;
  slug: string;
  status: string;
  logoUrl?: string | null;
  users: { id: number; email: string; name: string; createdAt: string }[];
  missionsCount: number;
  giftCardsCount: number;
  createdAt: string;
};

export async function adminListBrands(status?: string) {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<{ brands: AdminBrandItem[] }>(`/admin/brands${q}`);
}

export async function adminSuspendBrand(brandId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/brands/${brandId}/suspend`, { method: 'POST' });
}

export async function adminDeleteBrand(brandId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/brands/${brandId}/delete`, { method: 'POST' });
}

export async function adminReactivateBrand(brandId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/brands/${brandId}/reactivate`, { method: 'POST' });
}

// ----------------------- ADMIN: BRAND APPLICATIONS -----------------------

export type BrandApplicationItem = {
  id: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  contactEmail: string;
  contactName?: string | null;
  brandName: string;
  phone?: string | null;
  website?: string | null;
  instagram?: string | null;
  address?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  description?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedByUserId?: number | null;
};

export async function adminListBrandApplications(status: string = 'PENDING') {
  return apiFetch<{ applications: BrandApplicationItem[] }>(`/admin/brand-applications?status=${encodeURIComponent(status)}`);
}

export async function adminApproveBrandApplication(applicationId: number) {
  return apiFetch<{ success: boolean; message: string; brandUserEmail?: string; tempPassword?: string }>(
    `/admin/brand-applications/${applicationId}/approve`,
    { method: 'POST' },
  );
}

export async function adminRejectBrandApplication(applicationId: number) {
  return apiFetch<{ success: boolean; message: string }>(`/admin/brand-applications/${applicationId}/reject`, { method: 'POST' });
}

// ----------------------- ADMIN: PLATFORM (AQERA BUDGET & CAMPAIGNS) -----------------------

export type PlatformBudgetResponse = {
  platformAvailableCents: number;
  platformMarginCents: number;
  platformSpentCents: number;
};

export async function adminGetPlatformBudget() {
  return apiFetch<PlatformBudgetResponse>(`/admin/platform/budget`);
}

export type DailyMetricsItem = {
  id: number;
  dateKey: string;
  dau: number;
  newUsers: number;
  missionSubmits: number;
  missionApprovals: number;
  missionRejections: number;
  giftcardPurchases: number;
  marginEarnedCents: number;
  activationRate24h?: number;
  retentionD1?: number;
  retentionD7?: number;
  avgTimeToFirstRewardHours?: number;
  approvalRate?: number;
  completionRate?: number;
  avgMissionsPerActiveUser?: number;
  createdAt: string;
  updatedAt: string;
};

export async function adminGetDailyMetrics(from: string, to: string) {
  return apiFetch<{ metrics: DailyMetricsItem[] }>(
    `/admin/metrics/daily?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
}

export type RiskUserItem = {
  userId: number;
  email: string;
  riskScore: number;
  submitsLastHour: number;
  rejectRate: number;
  avgTimeToSubmitMs: number | null;
};

export async function adminGetRiskUsers(limit: number = 50) {
  return apiFetch<{ users: RiskUserItem[] }>(`/admin/risk/users?limit=${limit}`);
}

export type AiRiskSummaryResponse = {
  summary: string;
  suggestedActions: string[];
  factors: string[];
};

export async function adminAiRiskSummary(limit: number = 20) {
  return apiFetch<AiRiskSummaryResponse>(`/admin/ai/risk/summary?limit=${limit}`);
}

export type AiRiskUserResponse = {
  explanation: string;
  suggestedActions: string[];
  factors: string[];
};

export async function adminAiRiskUser(userId: number) {
  return apiFetch<AiRiskUserResponse>(`/admin/ai/risk/user/${userId}`, {
    method: 'POST',
  });
}

// ----------------------- ADMIN: ANALYTICS KPI V2/V3 -----------------------

export async function adminAnalyticsRecompute(body: { dateKey?: string; recomputeScores?: boolean; recomputePerformance?: boolean }) {
  return apiFetch<{ success: boolean; dateKey: string; recomputeScores: boolean; recomputePerformance: boolean }>(`/admin/analytics/recompute`, {
    method: 'POST',
    body: body ?? {},
  });
}

export type UserScoreItem = {
  userId: number;
  email: string;
  trustScore: number;
  riskLevel: string;
  rejects7d: number;
  submits1h: number;
  avgTimeToSubmitMs: number;
  updatedAt: string;
};

export async function adminGetUserScores(limit: number = 50) {
  return apiFetch<{ userScores: UserScoreItem[] }>(`/admin/analytics/userscores?limit=${limit}`);
}

export type MissionPerformanceItem = {
  id: number;
  missionTypeCode: string;
  platform: string;
  views7d: number;
  submits7d: number;
  approvals7d: number;
  rejections7d: number;
  completionRate7d: number;
  approvalRate7d: number;
  avgTimeToSubmitMs7d: number;
  updatedAt: string;
};

export async function adminGetMissionPerformance() {
  return apiFetch<{ missionPerformance: MissionPerformanceItem[] }>(`/admin/analytics/mission-performance`);
}

export type CreatePlatformCampaignPayload = {
  platform: string;
  missionTypeCode: string;
  quantity: number;
  title: string;
  description: string;
  actionUrl: string;
};

export async function adminCreatePlatformCampaign(payload: CreatePlatformCampaignPayload) {
  return apiFetch<{ success: boolean; message: string; mission: any }>(`/admin/platform/campaigns`, {
    method: 'POST',
    body: payload,
  });
}

export type PlatformCampaignItem = {
  id: number;
  title: string;
  description: string;
  actionUrl: string;
  platform: string | null;
  status: string;
  quantityTotal: number;
  quantityRemaining: number;
  missionTypeCode: string | null;
  missionTypeLabel: string | null;
  createdAt: string;
};

export async function adminListPlatformCampaigns() {
  return apiFetch<{ campaigns: PlatformCampaignItem[] }>(`/admin/platform/campaigns`);
}

// ----------------------- BRAND / AGENCY DASHBOARD -----------------------

export type BrandMeResponse = {
  brand: { id: number; name: string; slug: string; description?: string | null; logoUrl?: string | null; coverUrl?: string | null };
  budget: { totalCents: number; lockedCents: number; remainingCents: number };
  subscription?: {
    subscriptionStatus?: string | null;
    trialEndsAt?: string | null;
    plan?: string | null;
  };
};

export async function brandMe(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<BrandMeResponse>(`/brands/me${qs}`);
}

export type BrandProfileUpdatePayload = {
  description?: string;
  logoUrl?: string;
  website?: string;
  instagram?: string;
  coverUrl?: string;
  category?: string;
};

/** Brand category keys and French labels (for settings dropdown) */
export const BRAND_CATEGORIES: { value: string; label: string }[] = [
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'CAFE', label: 'Café' },
  { value: 'BARBER', label: 'Barbier' },
  { value: 'BOUTIQUE', label: 'Boutique' },
  { value: 'BEAUTE', label: 'Beauté' },
  { value: 'VOYAGE', label: 'Voyage' },
  { value: 'SANTE', label: 'Santé' },
  { value: 'DIVERTISSEMENT', label: 'Divertissement' },
  { value: 'SERVICES', label: 'Services' },
  { value: 'MODE', label: 'Mode' },
];

export async function brandUpdateMe(payload: BrandProfileUpdatePayload, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string; brand: any }>(`/brands/me${qs}`, {
    method: 'PATCH',
    body: payload,
  });
}

/** Upload logo image (file). Returns new logoUrl and brand. */
export async function brandUploadLogo(
  file: File,
  brandId?: number,
): Promise<{ success: boolean; logoUrl: string; brand: any }> {
  return brandUploadFile(file, 'logo', '/brands/me/logo', brandId) as Promise<{
    success: boolean;
    logoUrl: string;
    brand: any;
  }>;
}

/** Upload cover image (file). Returns new coverUrl and brand. */
export async function brandUploadCover(
  file: File,
  brandId?: number,
): Promise<{ success: boolean; coverUrl: string; brand: any }> {
  return brandUploadFile(file, 'cover', '/brands/me/cover', brandId) as Promise<{
    success: boolean;
    coverUrl: string;
    brand: any;
  }>;
}

async function brandUploadFile(
  file: File,
  fieldName: string,
  path: string,
  brandId?: number,
): Promise<{ success: boolean; [key: string]: any }> {
  const token = getToken();
  const formData = new FormData();
  formData.append(fieldName, file);
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  const base = normalizeBaseUrl(API_BASE_URL);
  const url = `${base}${path}${qs}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { method: 'POST', body: formData, headers });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!res.ok) {
    const msg = data?.message ?? (Array.isArray(data?.message) ? data.message.join('\n') : null) ?? `HTTP ${res.status}`;
    const err = new Error(typeof msg === 'string' ? msg : 'Upload impossible');
    (err as any).status = res.status;
    throw err;
  }
  return data;
}

/** Recharger le budget marque (amountCents > 0) — gardé pour compatibilité, préférer topup preview + confirm */
export async function brandDepositBudget(amountCents: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string; budget: { totalBudgetCents: number; availableCents: number; remainingCents: number } }>(
    `/brands/me/budget/deposit${qs}`,
    { method: 'POST', body: { amountCents } },
  );
}

export type TopupPreviewDenomination = { valueCents: number; quantity: number };

/** Preview recharge : proposition de répartition en cartes (20$ puis 10$) */
export async function brandBudgetTopupPreview(amountCents: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ amountCents: number; denominations: TopupPreviewDenomination[]; totalCents: number }>(
    `/brands/me/budget/topup/preview${qs}`,
    { method: 'POST', body: { amountCents } },
  );
}

/** Confirmer recharge : crédite le budget et crée les cartes cadeaux */
export async function brandBudgetTopupConfirm(
  amountCents: number,
  denominations: TopupPreviewDenomination[],
  brandId?: number,
) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{
    success: boolean;
    creditedCents: number;
    createdGiftcardsCount: number;
    denominations: TopupPreviewDenomination[];
    brandBudgetAfterCents?: number;
  }>(`/brands/me/budget/topup/confirm${qs}`, {
    method: 'POST',
    body: { amountCents, denominations },
  });
}

export type BrandMissionItem = {
  id: number;
  title: string;
  description: string;
  actionUrl: string;
  status: string;
  quantityTotal: number;
  quantityRemaining: number;
  createdAt: string;
  missionType: { id: number; code: string; label: string; userRewardCents: number; brandCostCents: number };
  attemptsCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
};

export async function brandListMissions(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ missions: BrandMissionItem[] }>(`/brands/missions${qs}`);
}

export type CreateBrandMissionPayload = {
  title: string;
  description: string;
  actionUrl: string;
  missionTypeId?: number;
  missionTypeCode?: string;
  quantityTotal: number;
  platform?: string;
};

export async function brandCreateMission(payload: CreateBrandMissionPayload, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string; mission: BrandMissionItem }>(`/brands/missions${qs}`, {
    method: 'POST',
    body: payload,
  });
}

export async function brandUpdateMission(missionId: number, payload: Partial<CreateBrandMissionPayload> & { status?: string }, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string; mission: BrandMissionItem }>(`/brands/missions/${missionId}${qs}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function brandSetMissionStatus(missionId: number, status: 'ACTIVE' | 'PAUSED', brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  const path = status === 'ACTIVE'
    ? `/brands/missions/${missionId}/activate`
    : `/brands/missions/${missionId}/pause`;
  return apiFetch<{ success: boolean; message: string; mission: BrandMissionItem }>(path + qs, {
    method: 'POST',
  });
}

export type CreateCampaignItem = {
  type: string;
  quantity: number;
  actionUrl: string;
  title?: string;
  description?: string;
};

export type CreateCampaignPayload = {
  name: string;
  objective?: string;
  durationDays: number;
  platforms?: string[];
  items: CreateCampaignItem[];
};

export type CreateCampaignResponse = {
  success: boolean;
  campaign: { id: number; name: string; status: string; createdAt: string };
  missions: Array<{ id: number; title: string; missionTypeCode: string; quantityTotal: number; quantityRemaining: number; status: string }>;
  totalCostCents: number;
  internalFeeCents: number;
  totalDebitCents: number;
};

export async function brandCreateCampaign(payload: CreateCampaignPayload, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<CreateCampaignResponse>(`/brands/campaigns${qs}`, {
    method: 'POST',
    body: payload,
  });
}

export type BrandCampaignListItem = {
  id: number;
  name: string;
  status: string;
  totalBudgetCents: number;
  durationDays: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  missionsCount: number;
};

export async function brandListCampaigns(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ campaigns: BrandCampaignListItem[] }>(`/brands/campaigns${qs}`);
}

export type BrandCampaignDetail = {
  id: number;
  name: string;
  objective: string | null;
  platforms: unknown;
  status: string;
  totalBudgetCents: number;
  durationDays: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  missions: Array<{
    id: number;
    title: string;
    missionTypeCode: string;
    quantityTotal: number;
    quantityRemaining: number;
    status: string;
  }>;
};

export async function brandGetCampaign(campaignId: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<BrandCampaignDetail>(`/brands/campaigns/${campaignId}${qs}`);
}

export type CampaignStatsResponse = {
  campaignId: number;
  campaignName: string;
  status: string;
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  actions: Record<string, { completed: number; target: number }>;
  costPerAction: Record<string, number>;
  dailyProgress: Array<{ date: string; actions: number }>;
};

export async function brandGetCampaignStats(campaignId: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<CampaignStatsResponse>(`/brands/campaigns/${campaignId}/stats${qs}`);
}

export type BrandSettingsResponse = {
  brandId: number;
  avgOrderValueCents: number;
  visitRateBps: number;
  leadRateBps: number;
  purchaseRateBps: number;
};

export async function brandGetSettings(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<BrandSettingsResponse>(`/brands/settings${qs}`);
}

export async function brandPatchSettings(
  body: { avgOrderValueCents?: number; visitRateBps?: number; leadRateBps?: number; purchaseRateBps?: number },
  brandId?: number,
) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<BrandSettingsResponse>(`/brands/settings${qs}`, { method: 'PATCH', body });
}

export type CampaignRoiResponse = {
  campaignId: number;
  campaignName: string;
  roiScore: number;
  grade: string;
  metrics: {
    approvedActions: number;
    rejectedActions: number;
    pendingActions: number;
    costPerActionCents: number;
    actionsPerDay: number;
    rejectionRate: number;
    avgReviewTimeMs: number;
    totalSpentCents: number;
  };
  subscores: {
    costScore: number;
    volumeScore: number;
    qualityScore: number;
    conversionScore: number;
    platformConsistencyScore: number;
    typeMixQualityScore: number;
  };
  breakdown: {
    byPlatform: Array<{ platform: string; count: number }>;
    byMissionType: Array<{ missionType: string; count: number }>;
  };
  projections: {
    estimatedProfileVisits: number;
    estimatedLeads: number;
    estimatedPurchases: number;
    projectedRevenueCents: number;
    projectedRoiMultiple: number;
  };
  benchmark: {
    averageCPA: number;
    averageRejectionRate: number;
    averageActionsPerDay: number;
    campaignPerformanceVsAverage: string[];
  };
  trend: 'UP' | 'STABLE' | 'DOWN';
  insights: string[];
  dailyStats: Array<{ date: string; approvedActions: number }>;
  assumptions: {
    visitRateBps: number;
    leadRateBps: number;
    purchaseRateBps: number;
    aovCents: number;
    note: string;
  };
};

export async function brandGetCampaignRoi(campaignId: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<CampaignRoiResponse>(`/brands/campaigns/${campaignId}/roi${qs}`);
}

export type AiCampaignBuilderInput = {
  objective?: string;
  budgetCents?: number;
  durationDays?: number;
  platforms?: string[];
  city?: string;
  campaignSize?: 'LITE' | 'STANDARD' | 'BOOST';
};

export type AiCampaignBuilderResponse = {
  campaignName: string;
  recommendedMissions: Array<{ type: string; quantity: number; title?: string; description?: string }>;
  budgetBreakdown: { totalCostCents: number; internalFeeCents: number; totalDebitCents: number };
  notes: string[];
};

export async function brandAiCampaignBuilder(input: AiCampaignBuilderInput) {
  return apiFetch<AiCampaignBuilderResponse>('/brand/ai/campaign-builder', {
    method: 'POST',
    body: input,
  });
}

// ----------------------- BILLING (auth) -----------------------

export async function billingCreateCheckoutSession(body?: { successUrl?: string; cancelUrl?: string }) {
  return apiFetch<{ url: string }>('/billing/checkout-session', {
    method: 'POST',
    body: body ?? {},
  });
}

export async function billingCreatePortalSession() {
  return apiFetch<{ url: string }>('/billing/portal', {
    method: 'POST',
    body: {},
  });
}

export type BrandStatsResponse = {
  missions: { total: number; active: number; paused: number; pendingApproval: number };
  attempts: { total: number; pending: number; approved: number; rejected: number };
  budget: { totalCents: number; lockedCents: number; remainingCents: number };
  revenue: { totalBudgetTopUpsCents: number; spentOnApprovedAttemptsCents: number };
  engagedUsers30d: { count: number; since: string };
  alerts: { lowBudget: boolean; lowBudgetThresholdCents: number };
};

export async function brandStats(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<BrandStatsResponse>(`/brands/stats${qs}`);
}

// ----------------------- BRAND: Staff (Employés) — Owner only -----------------------

export type BrandStaffItem = {
  id: number;
  email: string;
  name: string | null;
  isActive: boolean;
  createdAt: string;
  lastActiveAt: string | null;
};

export async function brandListStaff(brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ staff: BrandStaffItem[] }>(`/brands/staff${qs}`);
}

export async function brandCreateStaff(payload: { email: string; name?: string }, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ id: number; email: string; tempPassword: string; expiresAt: string }>(
    `/brands/staff${qs}`,
    { method: 'POST', body: payload },
  );
}

export async function brandDisableStaff(staffId: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string }>(`/brands/staff/${staffId}/disable${qs}`, {
    method: 'PATCH',
  });
}

export async function brandEnableStaff(staffId: number, brandId?: number) {
  const qs = brandId ? `?brandId=${encodeURIComponent(String(brandId))}` : '';
  return apiFetch<{ success: boolean; message: string }>(`/brands/staff/${staffId}/enable${qs}`, {
    method: 'PATCH',
  });
}

// ----------------------- ADMIN: AGENCY APPLICATIONS -----------------------

export type AgencyApplicationItem = {
  id: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  email: string;
  agencyName: string;
  contactName?: string | null;
  phone?: string | null;
  website?: string | null;
  instagram?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  description?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedById?: number | null;
};

export async function adminListAgencyApplications(status: string = 'PENDING') {
  return apiFetch<{ applications: AgencyApplicationItem[] }>(
    `/admin/agency-applications?status=${encodeURIComponent(status)}`,
  );
}

export async function adminApproveAgencyApplication(applicationId: number) {
  return apiFetch<{ success: boolean; message: string; agencyUserEmail?: string; tempPassword?: string }>(
    `/admin/agency-applications/${applicationId}/approve`,
    { method: 'POST' },
  );
}

export async function adminRejectAgencyApplication(applicationId: number) {
  return apiFetch<{ success: boolean; message: string }>(
    `/admin/agency-applications/${applicationId}/reject`,
    { method: 'POST' },
  );
}

// ----------------------- ANALYTICS (non-blocking, screen view) -----------------------

export async function trackScreenView(screen: string): Promise<void> {
  try {
    await apiFetch<unknown>(`/analytics/event`, {
      method: 'POST',
      body: { eventName: 'app_screen_view', metadata: { screen } },
      auth: true,
    });
  } catch {
    // Do not block the app if analytics fails
  }
}

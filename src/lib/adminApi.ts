import type { Suggestion } from "./types";

const TOKEN_KEY = "aws-community-admin-token";

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable — session simply will not persist */
  }
}

export class AdminSessionError extends Error {}

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAdminToken();
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    throw new AdminSessionError("Your admin session has ended. Please sign in again.");
  }
  const payload = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok) {
    throw new Error(payload?.message || "Something went wrong. Please try again.");
  }
  return payload as T;
}

export type AdminOverview = {
  members: number;
  events: number;
  registrations: number;
  announcements: number;
  suggestions: number;
  gallery: number;
  recentActivity: Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    created_at: string;
  }>;
  database?: {
    students: number | null;
    publishedSponsors: number | null;
    sponsorshipApplications: number | null;
    pendingSponsorshipApplications: number | null;
    verificationRequests: number | null;
    verifiedStudents: number | null;
  };
};

export async function adminLogin(email: string, password: string) {
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const payload = (await response.json().catch(() => null)) as
    | { accessToken: string; expiresAt: number | null; user: { id: string; displayName: string | null; role: string } ; message?: string }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || "Email or password is incorrect.");
  }
  return payload;
}

export function adminOverview() {
  return adminRequest<AdminOverview>("/api/admin/overview");
}

export function adminList<T = Record<string, unknown>>(resource: string) {
  return adminRequest<{ data: T[] }>(`/api/admin/${resource}`).then((result) => result.data);
}

export function adminCreate<T = Record<string, unknown>>(resource: string, body: Record<string, unknown>) {
  return adminRequest<{ data: T }>(`/api/admin/${resource}`, {
    method: "POST",
    body: JSON.stringify(body),
  }).then((result) => result.data);
}

export function adminUpdate<T = Record<string, unknown>>(resource: string, id: string, body: Record<string, unknown>) {
  return adminRequest<{ data: T }>(`/api/admin/${resource}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  }).then((result) => result.data);
}

export function adminDelete(resource: string, id: string) {
  return adminRequest<null>(`/api/admin/${resource}/${id}`, { method: "DELETE" });
}

export type AdminRegistration = {
  id: string;
  registration_code: string;
  event_id: string;
  event: { title: string } | null;
  full_name: string;
  college_email: string;
  contact_number: string;
  course: string;
  department: string;
  academic_year: string;
  student_id: string | null;
  participation_note: string | null;
  status: string;
  created_at: string;
};

export function adminRegistrations(params: { eventId?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params.eventId) query.set("eventId", params.eventId);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString();
  return adminRequest<{ data: AdminRegistration[] }>(`/api/admin/registrations${suffix ? `?${suffix}` : ""}`)
    .then((result) => result.data);
}

export function adminUpdateRegistrationStatus(id: string, status: string) {
  return adminRequest<{ data: { id: string; status: string } }>(`/api/admin/registrations/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  }).then((result) => result.data);
}

export async function adminDownloadRegistrationsCsv(eventId?: string) {
  const token = getAdminToken();
  const suffix = eventId ? `?eventId=${encodeURIComponent(eventId)}` : "";
  const response = await fetch(`/api/admin/registrations/export.csv${suffix}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error("Could not export registrations.");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "event-registrations.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function adminSuggestions(params: { status?: string; category?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString();
  return adminRequest<{ data: Suggestion[] }>(`/api/admin/suggestions${suffix ? `?${suffix}` : ""}`)
    .then((result) => result.data);
}

export function adminUpdateSuggestion(id: string, body: { status?: string; admin_note?: string | null }) {
  return adminRequest<{ data: Suggestion }>(`/api/admin/suggestions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  }).then((result) => result.data);
}

export type AdminSetting = { key: string; value: unknown; is_public: boolean; updated_at: string };

export function adminSettings() {
  return adminRequest<{ data: AdminSetting[] }>("/api/admin/settings").then((result) => result.data);
}

export function adminUpdateSetting(key: string, value: unknown, isPublic: boolean) {
  return adminRequest<{ data: AdminSetting }>(`/api/admin/settings/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: JSON.stringify({ value, is_public: isPublic }),
  }).then((result) => result.data);
}

export async function adminUploadMedia(file: File) {
  const token = getAdminToken();
  const form = new FormData();
  form.append("file", file);
  const response = await fetch("/api/admin/media", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    throw new AdminSessionError("Your admin session has ended. Please sign in again.");
  }
  const payload = (await response.json().catch(() => null)) as
    | { path: string; previewUrl: string; message?: string }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || "Could not upload this image.");
  }
  return payload;
}

export function adminMediaPreview(path: string) {
  const query = new URLSearchParams({ path });
  return adminRequest<{ url: string }>(`/api/admin/media/preview?${query}`).then((result) => result.url);
}

/* --------------------------------------------- sponsorship applications */

export type AdminSponsorshipApplication = {
  id: string;
  reference_code: string;
  organization_name: string;
  representative_name: string;
  designation: string;
  official_email: string;
  contact_number: string;
  website: string | null;
  sponsorship_type: string;
  preferred_initiative: string | null;
  budget_inr: number | null;
  proposal: string;
  document_path: string | null;
  document_url: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
};

export const SPONSORSHIP_STATUSES = [
  "submitted",
  "under_review",
  "contacted",
  "approved",
  "rejected",
  "completed",
] as const;

export function adminSponsorshipApplications(params: { status?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString();
  return adminRequest<{ data: AdminSponsorshipApplication[] }>(
    `/api/admin/sponsorship-applications${suffix ? `?${suffix}` : ""}`,
  ).then((result) => result.data);
}

export function adminUpdateSponsorshipApplication(
  id: string,
  body: { status?: string; admin_note?: string | null },
) {
  return adminRequest<{ data: { id: string; status: string; admin_note: string | null } }>(
    `/api/admin/sponsorship-applications/${id}`,
    { method: "PATCH", body: JSON.stringify(body) },
  ).then((result) => result.data);
}

/* ------------------------------------------------------- verifications */

export type AdminVerification = {
  id: string;
  student_name: string;
  email: string;
  college: string | null;
  course: string | null;
  profile_url: string | null;
  proof_path: string | null;
  proof_url: string | null;
  notes: string | null;
  status: string;
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export const VERIFICATION_STATUSES = [
  "pending_verification",
  "under_review",
  "verified",
  "resubmission_required",
  "rejected",
] as const;

export function adminVerifications(params: { status?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString();
  return adminRequest<{ data: AdminVerification[] }>(`/api/admin/verifications${suffix ? `?${suffix}` : ""}`)
    .then((result) => result.data);
}

export function adminUpdateVerification(
  id: string,
  body: { status?: string; admin_note?: string | null },
) {
  return adminRequest<{ data: { id: string; status: string; admin_note: string | null; reviewed_at: string | null } }>(
    `/api/admin/verifications/${id}`,
    { method: "PATCH", body: JSON.stringify(body) },
  ).then((result) => result.data);
}

export type AdminVerificationHistoryEntry = {
  id: string;
  status: string;
  note: string | null;
  created_at: string;
  actor: { display_name: string | null } | null;
};

/** Loads one verification with its full review history timeline. */
export function adminVerificationDetail(id: string) {
  return adminRequest<{ data: AdminVerification & { history: AdminVerificationHistoryEntry[] } }>(
    `/api/admin/verifications/${id}`,
  ).then((result) => result.data);
}

/* ------------------------------------------------- database + audit */

export type DatabaseHealth = {
  ok: boolean;
  checkedAt: string;
  latencyMs: number;
  checks: {
    database: { ok: boolean; detail?: string };
    storage: { ok: boolean; detail?: string };
  };
  counts: Record<string, number | null>;
  recentErrors: Array<{ at: string; message: string }>;
};

export function adminDatabaseHealth() {
  return adminRequest<DatabaseHealth>("/api/admin/database/health");
}

export type AdminAuditLog = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor: { display_name: string | null; role: string } | null;
};

export function adminAuditLogs(entityType?: string) {
  const suffix = entityType ? `?entityType=${encodeURIComponent(entityType)}` : "";
  return adminRequest<{ data: AdminAuditLog[] }>(`/api/admin/audit-logs${suffix}`).then((result) => result.data);
}

/* --------------------------------------------------------------- exports */

async function downloadCsv(path: string, filename: string) {
  const token = getAdminToken();
  const response = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    throw new AdminSessionError("Your admin session has ended. Please sign in again.");
  }
  if (!response.ok) throw new Error("Could not export these records.");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function adminDownloadSponsorshipApplicationsCsv(status?: string) {
  const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
  return downloadCsv(`/api/admin/sponsorship-applications/export.csv${suffix}`, "sponsorship-applications.csv");
}

export function adminDownloadVerificationsCsv(status?: string) {
  const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
  return downloadCsv(`/api/admin/verifications/export.csv${suffix}`, "builder-center-verifications.csv");
}

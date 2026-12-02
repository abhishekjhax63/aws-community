import type { VerificationStatus } from "./types";

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function humanizeStatus(value: string) {
  return value.replace(/_/g, " ");
}

export function daysUntil(value: string) {
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / 86_400_000);
}

/** Human labels for the community Builder Center verification statuses. */
export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  not_submitted: "Not Submitted",
  pending_verification: "Pending Verification",
  under_review: "Under Review",
  verified: "Verified by Community",
  resubmission_required: "Resubmission Required",
  rejected: "Rejected",
};

export function verificationStatusLabel(status: VerificationStatus | null | undefined) {
  return VERIFICATION_STATUS_LABELS[status ?? "not_submitted"];
}

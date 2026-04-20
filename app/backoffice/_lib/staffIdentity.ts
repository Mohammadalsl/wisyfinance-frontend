"use client";

const STORAGE_KEY = "wisy_staff_display_name";
const STORAGE_ID = "wisy_staff_id";

export function getStaffDisplayName(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem(STORAGE_KEY)?.trim() ||
    localStorage.getItem("backoffice_staff_name")?.trim() ||
    ""
  );
}

export function getStaffId(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(STORAGE_ID)?.trim() || "";
}

export function setStaffIdentity(displayName: string, staffId?: string) {
  if (typeof window === "undefined") return;
  if (displayName.trim()) localStorage.setItem(STORAGE_KEY, displayName.trim());
  if (staffId?.trim()) localStorage.setItem(STORAGE_ID, staffId.trim());
}

export function clearStaffIdentity() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_ID);
}

/** Fallback label when profile not stored (prompt user in UI). */
export function getStaffAttributionLabel(): string {
  const n = getStaffDisplayName();
  return n || "— (حدد الاسم في شريط الهوية)";
}

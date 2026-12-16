import type { SessionRole } from "@/auth";

export type Resource =
  | "agenda"
  | "appointments"
  | "clients"
  | "services"
  | "schedules"
  | "cashClosing"
  | "financialSummary"
  | "team"
  | "settings"
  | "reviews";

export type Action = "read" | "create" | "update" | "delete" | "receivePayment";

const STAFF_PERMISSIONS: Record<Resource, Action[]> = {
  agenda: ["read"],
  appointments: ["read", "update", "receivePayment"],
  clients: ["read"],
  services: [],
  schedules: ["read", "update"],
  cashClosing: [],
  financialSummary: [],
  team: [],
  settings: [],
  reviews: ["read"],
};

/**
 * Central RBAC permission matrix enforced on every admin API route.
 */
export function can(role: SessionRole, action: Action, resource: Resource): boolean {
  if (role === "ADMIN") {
    return true;
  }
  return STAFF_PERMISSIONS[resource]?.includes(action) ?? false;
}

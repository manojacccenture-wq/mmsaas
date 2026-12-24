// tenant.transform.ts

import {
  type TenantApiResponse,
  type TenantUI,
  type TenantUserUI,
} from "@/features/tenantManagement/api/tenant.types";

export const mapTenantToUI = (t: TenantApiResponse): TenantUI => ({
  id: t._id,
  name: t.name,
  plan: t.planName || t.dataMode,
  users: typeof t.activeUsers === "number" ? String(t.activeUsers) : "-",
  status: t.isActive ? "Active" : "Inactive",
  subscriptionSource: t.subscriptionSource ?? null,
  sourceId: t.sourceId ?? null,
  subscriptionStatus: t.subscriptionStatus ?? null,
  trialEndsAt: t.trialEndsAt ?? null,
  endDate: t.endDate ?? null,
});

export const mapTenantUserToUI = (u: any): TenantUserUI => {
  return {
    id: u.userId?._id || u.userId || u._id,
    email: u.userId?.email || u.email,
    role: u.businessRoleId || "",
    roleName: u.businessRole || "No Role",
    productIds: u.productIds || [],
    appRoles: (u as any).appRoles || [],
  };
};

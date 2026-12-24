// tenant.types.ts
import type {
  LaunchType,
  LaunchMode,
  ProvisioningProvider,
  ProvisioningEnvironment,
} from "@/features/superadmin/types/product.types";

export type SubscriptionSource = "MANUAL" | "DEMO_TRIAL" | "PAID" | null;

export interface TenantApiResponse {
  _id: string;
  name: string;
  dataMode: string;
  isActive: boolean;
  subscriptionSource?: SubscriptionSource;
  sourceModel?: string | null;
  sourceId?: string | null;
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
  endDate?: string | null;
  planName?: string | null;
  planCode?: string | null;
  activeUsers?: number;
}

export interface TenantUI {
  id: string;
  name: string;
  plan: string;
  users: string;
  status: string;
  subscriptionSource: SubscriptionSource;
  sourceId: string | null;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  endDate: string | null;
}

export interface TenantProductItem {
  id?: string;
  _id: string;
  name: string;
  code: string;
  description: string;
  url: string;
  launchType: LaunchType;
  launchMode: LaunchMode;
  launchPathTemplate: string | null;
  requiresAppRole: boolean;
  requiresTenantProvisioning: boolean;
  provisioningProvider: ProvisioningProvider | null;
  provisioningEnvironment: ProvisioningEnvironment | null;
  isDefaultForTrial: boolean;
  isExternal: boolean;
  displayOrder: number;
  isActive: boolean;
  isEnabled: boolean;
  assignmentStatus: "assigned" | "available" | "disabled" | "inactive";
  tenantProductId: string | null;
  assignedAt: string | null;
  disabledAt: string | null;
  activeUserCount: number;
}

export interface TenantProductsSummary {
  currentProducts: number;
  maxProducts: number;
  planName: string | null;
  planCode: string | null;
  subscriptionStatus: string | null;
  subscriptionSource: SubscriptionSource;
  trialEndsAt: string | null;
  endDate: string | null;
  isSubscriptionActive: boolean;
}

export interface TenantProductsOverviewResponse {
  success: boolean;
  data: {
    tenant: { _id: string; name: string; isActive: boolean };
    summary: TenantProductsSummary;
    products: TenantProductItem[];
  };
}

export interface TenantUserApi {
  _id: string;
  userId: { _id: string; email: string; isActive: boolean };
  businessRole?: string;
  capabilities?: string[];
}

export interface TenantUserUI {
  id: string;
  email: string;
  role: string;
  roleName?: string;
  productIds?: string[];
  appRoles?: string[];
}

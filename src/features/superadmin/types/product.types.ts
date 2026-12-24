export type LaunchType = "redirect" | "iframe" | "new_tab";
export type LaunchMode = "sso" | "direct_tenant" | "direct";
export type ProvisioningProvider = "FOODERP";
export type ProvisioningEnvironment = "DEV" | "QA" | "PROD";

export interface ProductConfig {
  _id?: string;
  code: string;
  name: string;
  description?: string;
  url?: string;
  launchType?: LaunchType;
  launchMode?: LaunchMode;
  launchPathTemplate?: string | null;
  requiresAppRole: boolean;
  requiresTenantProvisioning?: boolean;
  provisioningProvider?: ProvisioningProvider | null;
  provisioningEnvironment?: ProvisioningEnvironment | null;
  isDefaultForTrial?: boolean;
  isExternal?: boolean;
  displayOrder?: number;
  isActive?: boolean;
}

export interface ProductApiResponse extends ProductConfig {
  _id: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProductUI {
  id: string;
  code: string;
  name: string;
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
}

export interface ProductFormPayload {
  code: string;
  name: string;
  description?: string;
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
  isActive?: boolean;
}

export interface AdminProductsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  includeInactive?: boolean;
}

export interface AdminProductsApiResponse {
  success: boolean;
  data: {
    products: ProductApiResponse[];
    pagination: {
      total: number;
      page: number;
      pages: number;
    };
  };
}

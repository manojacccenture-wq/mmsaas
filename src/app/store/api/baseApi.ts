// store/api/baseApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "@/app/store/api/axiosBaseQuery";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Auth", "Tenant", "TenantUser", "TenantRole", "DemoRequest", "BillingPlan", "TenantSubscription", "DashboardStats", "BusinessRole", "Capability", "Membership", "Product", "TenantProduct"],
  endpoints: () => ({}),
});
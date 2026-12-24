import axios from "axios";



type FailedRequest = {
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
};


const baseURL = import.meta.env.VITE_API_URL || "/";

export const USE_MOCK_API =
  import.meta.env.VITE_USE_MOCK_API === "true";

let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let store: any;

export const injectStore = (_store: any) => {
  store = _store;
};

// 🔥 Automatically inject headers based on Redux state
apiClient.interceptors.request.use((config) => {
  if (store) {
    const state = store.getState();
    const tenantId = state.auth.activeTenantId;
    const productId = state.auth.activeProductId;
    
    const roleId = state.auth.activeRole;

    if (tenantId) {
      config.headers["x-tenant-id"] = tenantId;
    }
    
    if (productId && !config.headers["x-product-id"]) {
      config.headers["x-product-id"] = productId;
    }

    if (roleId) {
      config.headers["x-role"] = roleId;
    }
  }

  // Fallback: If not set from Redux, check if tenantId was passed in params
  if (!config.headers["x-tenant-id"] && config.params?.tenantId) {
    config.headers["x-tenant-id"] = config.params.tenantId;
  }

  return config;
});





const processQueue = (error: unknown, success: unknown = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(success);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // ❌ If no response OR not 401 → reject
    if (!error.response || error.response.status !== 401) {
      return Promise.reject(error);
    }

    // 🔥 SKIP auth bootstrap / credential routes (avoid refresh loop on failed login)
    const requestUrl = originalRequest?.url || "";
    const isAuthRoute =
      requestUrl.includes("/auth/me") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/verify-login-mfa");

    if (isAuthRoute) {
      return Promise.reject(error);
    }

    // ❌ Prevent infinite retry
    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    // 🔁 If already refreshing → queue
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then(() => apiClient(originalRequest))
        .catch((err) => Promise.reject(err));
    }

    isRefreshing = true;

    try {
      // 🔥 CALL REFRESH
      await apiClient.post("/v1/api/auth/refresh");

      processQueue(null);

      return apiClient(originalRequest);

    } catch (refreshError) {
      processQueue(refreshError, null);

      // 🔥 Logout
      window.location.href = "/";

      return Promise.reject(refreshError);

    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;

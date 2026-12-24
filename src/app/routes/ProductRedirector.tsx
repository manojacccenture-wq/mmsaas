import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppSelector } from "@/app/store/hook";
import AlertBanner from "@/features/Dashboard/components/widgets/AlertBanner";
import Card from "@/shared/components/UI/Card/Card";
import authService from "@/features/auth/api/authApi";
import type { ProductConfig } from "@/features/superadmin/types/product.types";

const isSafeHttpUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const buildSsoLaunchUrl = (destinationUrl: string, token: string, returnUrl: string): string => {
  const launchUrl = new URL(destinationUrl);
  let basePath = launchUrl.pathname.replace(/\/+$/, "");

  if (!basePath.endsWith("/sso")) {
    // Preserve virtual directory base paths (e.g. /foo/dashboard/menu -> /foo/sso).
    const dashboardIdx = basePath.indexOf("/dashboard");
    if (dashboardIdx !== -1) {
      basePath = basePath.slice(0, dashboardIdx);
    }
    launchUrl.pathname = `${basePath}/sso`;
  }

  launchUrl.searchParams.set("code", token);
  launchUrl.searchParams.set("returnUrl", returnUrl);
  return launchUrl.toString();
};

const ProductRedirector: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId, productCode } = useParams();
  const { activeContext, workspaces, loading, sessionRestored } = useAppSelector((state) => state.auth);

  const [error, setError] = useState<string | null>(null);
  const [isSubscriptionExpired, setIsSubscriptionExpired] = useState(false);
  const [blockedLaunch, setBlockedLaunch] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    if (loading || !sessionRestored) {
      return;
    }

    if (!productCode) {
      setError("Invalid product launch request. No product code provided.");
      return;
    }

    let product: ProductConfig | undefined = activeContext?.products?.find(
      (p: ProductConfig) => p.code === productCode
    );

    if (!product) {
      const workspace = workspaces?.find((w: { tenantId: string; products?: ProductConfig[] }) => w.tenantId === tenantId);
      product = workspace?.products?.find((p: ProductConfig) => p.code === productCode);
    }

    if (!product) {
      setError(`You do not have access to product '${productCode}' in this workspace.`);
      return;
    }

    const configuredUrl = product.url || "";

    if (!configuredUrl) {
      setError(`Product '${productCode}' is not configured with a destination URL in the platform database.`);
      return;
    }

    const performLaunch = async () => {
      const returnUrl = `${window.location.origin}/app/${tenantId}/dashboard`;

      try {
        const response = await authService.generateLaunchToken(returnUrl, product.code);
        const data = response.data || {};
        const effectiveLaunchMode = data.launchMode || product.launchMode || "sso";
        const effectiveLaunchType = data.launchType || product.launchType || "redirect";

        let targetUrl: string | null = null;

        if (effectiveLaunchMode === "direct_tenant" || effectiveLaunchMode === "direct") {
          targetUrl = data.launchUrl || null;
        } else if (data.launchUrl) {
          targetUrl = data.launchUrl;
        } else if (data.token) {
          targetUrl = buildSsoLaunchUrl(configuredUrl, data.token, returnUrl);
        }

        if (!targetUrl || !isSafeHttpUrl(targetUrl)) {
          setError("Received an invalid launch URL from the server.");
          return;
        }

        if (effectiveLaunchType === "new_tab") {
          const popup = window.open(targetUrl, "_blank", "noopener,noreferrer");
          if (popup) {
            navigate(`/app/${tenantId}/dashboard`, { replace: true });
          } else {
            setBlockedLaunch({ url: targetUrl, name: product.name });
          }
          return;
        }

        window.location.replace(targetUrl);
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number; data?: { code?: string; error?: string; message?: string } } };
        const errData = axiosErr.response?.data;
        if (axiosErr.response?.status === 403 || errData?.code === "SUBSCRIPTION_EXPIRED") {
          setIsSubscriptionExpired(true);
          setError(
            errData?.error ||
              errData?.message ||
              "Your workspace trial has expired. Please upgrade your plan in Billing to continue accessing applications."
          );
        } else {
          setError(
            errData?.error ||
              errData?.message ||
              "Failed to securely launch the application."
          );
        }
      }
    };

    performLaunch();
  }, [tenantId, productCode, activeContext, workspaces, loading, sessionRestored, navigate]);

  if (error) {
    return (
      <div className="flex justify-center mt-12">
        <div className="max-w-xl w-full">
          <Card padding="p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4">
              {isSubscriptionExpired ? "Subscription Required" : "Application Launch Failed"}
            </h2>
            <AlertBanner variant="error" message={error} />
            {isSubscriptionExpired && (
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => navigate(`/app/${tenantId}/billing`)}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-medium text-sm rounded-lg shadow-sm transition-colors"
                >
                  View Billing & Plans
                </button>
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  }

  if (blockedLaunch) {
    return (
      <div className="flex justify-center mt-12">
        <div className="max-w-xl w-full">
          <Card padding="p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              Ready to Launch {blockedLaunch.name}
            </h2>
            <p className="text-sm text-slate-600 mb-5">
              Your browser blocked the new tab from opening automatically. Click the button below to open{" "}
              <span className="font-semibold text-slate-800">{blockedLaunch.name}</span>.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={blockedLaunch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-lg shadow-sm transition-colors"
              >
                Open {blockedLaunch.name}
              </a>
              <button
                type="button"
                onClick={() => navigate(`/app/${tenantId}/dashboard`, { replace: true })}
                className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-lg transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      <p className="text-slate-500 font-medium">Launching application securely...</p>
    </div>
  );
};

export default ProductRedirector;

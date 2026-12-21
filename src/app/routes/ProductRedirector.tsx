import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppSelector } from "@/app/store/hook";
import AlertBanner from "@/features/Dashboard/components/widgets/AlertBanner";
import Card from "@/shared/components/UI/Card/Card";
import authService from "@/features/auth/api/authApi";

const buildSsoLaunchUrl = (destinationUrl: string, token: string, returnUrl: string): string => {
  const launchUrl = new URL(destinationUrl);
  let basePath = launchUrl.pathname.replace(/\/+$/, "");

  if (!basePath.endsWith("/sso")) {
    // If the configured product URL is a deep route (e.g. /fooderp-qa/dashboard/menu),
    // preserve the app base path (/fooderp-qa) instead of overwriting pathname with root "/sso".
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

  useEffect(() => {
    // If Redux is currently hydrating or fetching session, wait.
    if (loading || !sessionRestored) {
      return; 
    }

    if (!productCode) {
      setError("Invalid product launch request. No product code provided.");
      return;
    }

    // 1. Find if this product is assigned to the current user
    let product = activeContext?.products?.find((p: any) => p.code === productCode);

    // Fallback: search in all workspaces if not found in activeContext
    if (!product) {
      const workspace = workspaces?.find((w: any) => w.tenantId === tenantId);
      product = workspace?.products?.find((p: any) => p.code === productCode);
    }

    if (!product) {
      setError(`You do not have access to product '${productCode}' in this workspace.`);
      return;
    }

    // 2. Read the configuration straight from Redux (populated by MongoDB)
    const url = product.url;

    if (!url) {
      setError(`Product '${productCode}' is not configured with a destination URL in the platform database.`);
      return;
    }

    const performLaunch = async () => {
      const returnUrl = `${window.location.origin}/app/${tenantId}/dashboard`;
      
      try {
        const response = await authService.generateLaunchToken(returnUrl);
        if (response.data && response.data.token) {
          const finalLaunchUrl = buildSsoLaunchUrl(url, response.data.token, returnUrl);
          window.location.replace(finalLaunchUrl);
        } else {
          setError("Received an invalid launch response from the server.");
        }
      } catch (err: any) {
        const errData = err.response?.data;
        if (err.response?.status === 403 || errData?.code === "SUBSCRIPTION_EXPIRED") {
          setIsSubscriptionExpired(true);
          setError(errData?.error || errData?.message || "Your workspace trial has expired. Please upgrade your plan in Billing to continue accessing applications.");
        } else {
          setError(errData?.error || errData?.message || "Failed to securely negotiate SSO launch token with the server.");
        }
      }
    };

    performLaunch();
  }, [tenantId, productCode, activeContext, workspaces, loading, sessionRestored]);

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

  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      <p className="text-slate-500 font-medium">Launching application securely...</p>
    </div>
  );
};

export default ProductRedirector;

import React, { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Table, { type Column } from "@/shared/components/UI/Table/Table";
import Button from "@/shared/components/UI/Button/Button";
import Modal from "@/shared/components/Modal/Modal";
import { useAppDispatch } from "@/app/store/hook";
import { showToast } from "@/shared/components/Toast/api/toastSlice";
import {
  useGetTenantProductsQuery,
  useAssignTenantProductMutation,
  useRemoveTenantProductMutation,
  useRetryTenantProductProvisionMutation,
} from "../../api/tenantApi";
import type { TenantProductItem } from "../../api/tenant.types";

type ProductStatusFilter = "all" | "assigned" | "available" | "inactive";

interface ViewState {
  search: string;
  status: ProductStatusFilter;
  removeTarget: TenantProductItem | null;
  busyProductId: string | null;
}

const assignmentBadge: Record<
  TenantProductItem["assignmentStatus"],
  { label: string; className: string }
> = {
  assigned: { label: "Assigned", className: "bg-green-100 text-green-800" },
  available: { label: "Available", className: "bg-blue-100 text-blue-800" },
  disabled: { label: "Removed", className: "bg-amber-100 text-amber-800" },
  inactive: { label: "Inactive Product", className: "bg-gray-100 text-gray-600" },
};

const sourceLabelMap: Record<string, string> = {
  MANUAL: "Manual · No Expiry",
  DEMO_TRIAL: "Demo Trial",
  PAID: "Paid",
};

const TenantProducts: React.FC = () => {
  const { tenantId } = useParams<{ tenantId: string }>();
  const dispatch = useAppDispatch();

  const [view, setView] = useState<ViewState>({
    search: "",
    status: "all",
    removeTarget: null,
    busyProductId: null,
  });

  const { data: res, isLoading, isFetching, error } = useGetTenantProductsQuery(
    {
      tenantId: tenantId!,
      search: view.search.trim() || undefined,
      status: view.status,
    },
    { skip: !tenantId }
  );

  const [assignProduct, { isLoading: isAssigning }] = useAssignTenantProductMutation();
  const [removeProduct, { isLoading: isRemoving }] = useRemoveTenantProductMutation();
  const [retryProvision, { isLoading: isRetrying }] =
    useRetryTenantProductProvisionMutation();

  const summary = res?.data?.summary ?? null;
  const products = useMemo(
    () => (res?.data?.products ?? []).map((p) => ({ ...p, id: p._id })),
    [res]
  );

  const isAtProductLimit = Boolean(
    summary && summary.maxProducts > 0 && summary.currentProducts >= summary.maxProducts
  );
  const isSubscriptionInactive = Boolean(summary && !summary.isSubscriptionActive);

  const handleAssign = async (product: TenantProductItem) => {
    if (!tenantId) return;
    setView((prev) => ({ ...prev, busyProductId: product._id }));
    try {
      const result = await assignProduct({ tenantId, productId: product._id }).unwrap();
      const { provisioningStatus, provisioningMessage } = result.data;

      if (provisioningStatus === "failed") {
        dispatch(
          showToast({
            message: `${product.name} assigned, but provisioning failed: ${provisioningMessage}`,
            type: "error",
          })
        );
      } else {
        dispatch(
          showToast({
            message: `${product.name} assigned successfully.${
              provisioningStatus === "success" ? ` ${provisioningMessage}` : ""
            }`,
            type: "success",
          })
        );
      }
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      dispatch(
        showToast({
          message: apiErr?.data?.message || apiErr?.message || "Failed to assign product",
          type: "error",
        })
      );
    } finally {
      setView((prev) => ({ ...prev, busyProductId: null }));
    }
  };

  const handleRetryProvision = async (product: TenantProductItem) => {
    if (!tenantId) return;
    setView((prev) => ({ ...prev, busyProductId: product._id }));
    try {
      const result = await retryProvision({ tenantId, productId: product._id }).unwrap();
      const ok = result.data.provisioningStatus !== "failed";
      dispatch(
        showToast({
          message: result.data.provisioningMessage,
          type: ok ? "success" : "error",
        })
      );
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      dispatch(
        showToast({
          message: apiErr?.data?.message || apiErr?.message || "Failed to retry provisioning",
          type: "error",
        })
      );
    } finally {
      setView((prev) => ({ ...prev, busyProductId: null }));
    }
  };

  const handleConfirmRemove = async () => {
    const target = view.removeTarget;
    if (!tenantId || !target) return;
    setView((prev) => ({ ...prev, busyProductId: target._id }));
    try {
      const result = await removeProduct({ tenantId, productId: target._id }).unwrap();
      dispatch(
        showToast({
          message: `${target.name} removed from tenant (${result.data.affectedUsersCount} user assignment(s) deactivated; external data preserved).`,
          type: "success",
        })
      );
      setView((prev) => ({ ...prev, removeTarget: null }));
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      dispatch(
        showToast({
          message: apiErr?.data?.message || apiErr?.message || "Failed to remove product",
          type: "error",
        })
      );
    } finally {
      setView((prev) => ({ ...prev, busyProductId: null }));
    }
  };

  const columns: Column<TenantProductItem>[] = [
    {
      key: "name",
      label: "Product",
      render: (_, row) => (
        <div>
          <p className="font-semibold text-gray-900">{row.name}</p>
          <p className="text-xs text-gray-500 font-mono">{row.code}</p>
        </div>
      ),
    },
    {
      key: "assignmentStatus",
      label: "Assignment",
      render: (_, row) => {
        const badge = assignmentBadge[row.assignmentStatus];
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      key: "isActive",
      label: "Catalog Status",
      render: (value) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
            value ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"
          }`}
        >
          {value ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "provisioningEnvironment",
      label: "Provisioning",
      render: (_, row) =>
        row.requiresTenantProvisioning && row.provisioningProvider ? (
          <span className="text-xs font-medium text-gray-700">
            {row.provisioningProvider} · {row.provisioningEnvironment || "Unset"}
          </span>
        ) : (
          <span className="text-xs text-gray-400">None</span>
        ),
    },
    {
      key: "launchMode",
      label: "Launch",
      render: (_, row) => (
        <span className="text-xs text-gray-600 capitalize">
          {row.launchMode.replace("_", " ")} / {row.launchType.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "assignedAt",
      label: "Assigned",
      render: (_, row) => (
        <span className="text-xs text-gray-600">
          {row.assignedAt ? new Date(row.assignedAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      key: "activeUserCount",
      label: "Users",
      render: (_, row) => (
        <span className="text-sm font-medium text-gray-700">
          {row.isEnabled ? row.activeUserCount : "—"}
        </span>
      ),
    },
  ];

  const loadError = error
    ? (error as { data?: { message?: string } })?.data?.message ||
      "Failed to load tenant products."
    : null;

  return (
    <div className="p-6 flex flex-col gap-6">
      {/* Header & Usage Summary */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Assign or remove products for this tenant. Removing a product never deletes external operational data.
          </p>
        </div>

        {summary && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm">
              <span className="text-gray-500">Plan: </span>
              <span className="font-semibold text-gray-900">
                {summary.planName || "—"}
              </span>
              {summary.subscriptionSource && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                  {sourceLabelMap[summary.subscriptionSource] || summary.subscriptionSource}
                </span>
              )}
            </div>
            <div
              className={`border rounded-xl px-4 py-2 text-sm font-semibold ${
                isAtProductLimit
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-white border-gray-200 text-gray-900"
              }`}
            >
              {summary.currentProducts} /{" "}
              {summary.maxProducts > 0 ? summary.maxProducts : "Unlimited"} Products
            </div>
          </div>
        )}
      </div>

      {/* Limit / Subscription Warnings */}
      {isSubscriptionInactive && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          This tenant's subscription is{" "}
          <span className="font-semibold">{summary?.subscriptionStatus || "inactive"}</span>.
          Assigning additional products is disabled until the subscription is active.
        </div>
      )}
      {!isSubscriptionInactive && isAtProductLimit && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg">
          Product limit reached ({summary?.currentProducts}/{summary?.maxProducts} for{" "}
          <span className="font-semibold">{summary?.planName}</span>). Remove a product or
          upgrade the tenant's plan to assign another.
        </div>
      )}
      {loadError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {loadError}
        </div>
      )}

      {/* Filters (consolidated view state) */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={view.search}
          onChange={(e) => setView((prev) => ({ ...prev, search: e.target.value }))}
          placeholder="Search by product name or code..."
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={view.status}
          onChange={(e) =>
            setView((prev) => ({
              ...prev,
              status: e.target.value as ProductStatusFilter,
            }))
          }
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Products</option>
          <option value="assigned">Assigned</option>
          <option value="available">Available</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Product Table */}
      <Table<TenantProductItem>
        columns={columns}
        data={products}
        loading={isLoading || isFetching}
        emptyMessage="No products match the current filter"
        actions={(row) => {
          const isRowBusy = view.busyProductId === row._id;
          if (row.isEnabled) {
            return (
              <div className="flex gap-2">
                {row.requiresTenantProvisioning && (
                  <Button
                    size="sm"
                    variant="outlinePrimary"
                    onClick={() => handleRetryProvision(row)}
                    disabled={isRowBusy || isRetrying || isRemoving}
                  >
                    {isRowBusy && isRetrying ? "Retrying..." : "Retry Provision"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outlineDanger"
                  onClick={() => setView((prev) => ({ ...prev, removeTarget: row }))}
                  disabled={isRowBusy || isRemoving}
                >
                  Remove
                </Button>
              </div>
            );
          }

          if (!row.isActive) {
            return (
              <Button size="sm" variant="outlineSecondary" disabled>
                Inactive
              </Button>
            );
          }

          return (
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleAssign(row)}
              disabled={isRowBusy || isAssigning || isAtProductLimit || isSubscriptionInactive}
            >
              {isRowBusy && isAssigning ? "Assigning..." : "Assign"}
            </Button>
          );
        }}
      />

      {/* Safe Remove Confirmation Modal */}
      <Modal
        isOpen={Boolean(view.removeTarget)}
        onClose={() => setView((prev) => ({ ...prev, removeTarget: null }))}
        header={<h2>Remove Product Assignment</h2>}
        width="440px"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">
            Remove{" "}
            <span className="font-semibold text-gray-900">
              {view.removeTarget?.name}
            </span>{" "}
            from this tenant?
          </p>
          <p className="text-xs text-gray-500">
            This safely disables the product for the tenant and deactivates{" "}
            <span className="font-semibold">
              {view.removeTarget?.activeUserCount ?? 0}
            </span>{" "}
            active user assignment(s). Saved user roles, assignment history, and external
            FoodERP franchise/outlet records are preserved.
          </p>
          {summary && summary.currentProducts <= 1 && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">
              Warning: Removing this product leaves this tenant with zero enabled products.
            </p>
          )}
          <div className="flex justify-end gap-3 mt-4">
            <Button
              variant="outlineSecondary"
              onClick={() => setView((prev) => ({ ...prev, removeTarget: null }))}
              disabled={isRemoving}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmRemove}
              disabled={isRemoving}
            >
              {isRemoving ? "Removing..." : "Confirm Remove"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TenantProducts;

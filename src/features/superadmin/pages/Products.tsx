import React, { useMemo, useState } from "react";
import Button from "@/shared/components/UI/Button/Button";
import Table from "@/shared/components/UI/Table/Table";
import type { Column } from "@/shared/components/UI/Table/Table";
import Pagination from "@/shared/components/UI/Table/Pagination";
import Modal from "@/shared/components/Modal/Modal";
import { useAppDispatch } from "@/app/store/hook";
import { showToast } from "@/shared/components/Toast/api/toastSlice";
import {
  useGetAdminProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useToggleProductStatusMutation,
} from "@/features/products/api/productApi";
import ProductFormModal from "../components/ProductFormModal";
import type {
  ProductApiResponse,
  ProductFormPayload,
  ProductUI,
} from "../types/product.types";

const mapProductToUI = (doc: ProductApiResponse): ProductUI => ({
  id: doc._id,
  code: doc.code,
  name: doc.name,
  description: doc.description ?? "",
  url: doc.url ?? "",
  launchType: doc.launchType ?? "redirect",
  launchMode: doc.launchMode ?? "sso",
  launchPathTemplate: doc.launchPathTemplate ?? null,
  requiresAppRole: doc.requiresAppRole,
  requiresTenantProvisioning: doc.requiresTenantProvisioning ?? true,
  provisioningProvider: doc.provisioningProvider ?? null,
  provisioningEnvironment: doc.provisioningEnvironment ?? null,
  isDefaultForTrial: Boolean(doc.isDefaultForTrial),
  isExternal: doc.isExternal ?? true,
  displayOrder: doc.displayOrder ?? 0,
  isActive: doc.isActive ?? true,
});

interface ProductsViewState {
  page: number;
  search: string;
  includeInactive: boolean;
  formOpen: boolean;
  editingProduct: ProductUI | null;
  statusTarget: ProductUI | null;
}

const Products: React.FC = () => {
  const dispatch = useAppDispatch();
  const itemsPerPage = 10;

  const [view, setView] = useState<ProductsViewState>({
    page: 1,
    search: "",
    includeInactive: true,
    formOpen: false,
    editingProduct: null,
    statusTarget: null,
  });

  const { data: responseData, isLoading, isFetching, error } = useGetAdminProductsQuery({
    page: view.page,
    limit: itemsPerPage,
    search: view.search.trim() || undefined,
    includeInactive: view.includeInactive,
  });

  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [toggleStatus, { isLoading: isToggling }] = useToggleProductStatusMutation();

  const products = useMemo(
    () => (responseData?.data?.products ?? []).map(mapProductToUI),
    [responseData]
  );

  const pagination = responseData?.data?.pagination ?? {
    total: 0,
    page: 1,
    pages: 1,
  };

  const handleSave = async (payload: ProductFormPayload) => {
    try {
      if (view.editingProduct) {
        const { code: _code, ...updates } = payload;
        await updateProduct({ id: view.editingProduct.id, data: updates }).unwrap();
        dispatch(showToast({ message: "Product updated successfully", type: "success" }));
      } else {
        await createProduct(payload).unwrap();
        dispatch(showToast({ message: "Product created successfully", type: "success" }));
      }
      setView((prev) => ({ ...prev, formOpen: false, editingProduct: null }));
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      dispatch(
        showToast({
          message: apiErr?.data?.message || apiErr?.message || "Failed to save product",
          type: "error",
        })
      );
    }
  };

  const handleConfirmToggleStatus = async () => {
    const target = view.statusTarget;
    if (!target) return;

    try {
      await toggleStatus({ id: target.id, isActive: !target.isActive }).unwrap();
      dispatch(
        showToast({
          message: `Product ${target.isActive ? "deactivated" : "activated"} successfully`,
          type: "success",
        })
      );
      setView((prev) => ({ ...prev, statusTarget: null }));
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      dispatch(
        showToast({
          message: apiErr?.data?.message || apiErr?.message || "Failed to update product status",
          type: "error",
        })
      );
    }
  };

  const columns: Column<ProductUI>[] = [
    { key: "name", label: "Name" },
    { key: "code", label: "Code" },
    {
      key: "url",
      label: "Base URL",
      render: (val) => (
        <span className="text-xs text-gray-600 break-all max-w-[220px] inline-block">
          {(val as string) || "—"}
        </span>
      ),
    },
    {
      key: "launchMode",
      label: "Launch",
      render: (_, row) => (
        <span className="text-xs text-gray-700">
          {row.launchMode} · {row.launchType}
        </span>
      ),
    },
    {
      key: "provisioningEnvironment",
      label: "Provisioning",
      render: (_, row) =>
        row.requiresTenantProvisioning ? (
          <span className="inline-flex px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-medium">
            {row.provisioningProvider || "—"} · {row.provisioningEnvironment || "—"}
          </span>
        ) : (
          <span className="text-xs text-gray-400">None</span>
        ),
    },
    {
      key: "requiresAppRole",
      label: "App Role",
      render: (val) => (
        <span className="text-xs text-gray-700">{val ? "Required" : "None"}</span>
      ),
    },
    {
      key: "isDefaultForTrial",
      label: "Trial",
      render: (val) => (
        <span className="text-xs text-gray-700">{val ? "Yes" : "No"}</span>
      ),
    },
    { key: "displayOrder", label: "Order" },
    {
      key: "isActive",
      label: "Status",
      render: (val) => {
        const active = Boolean(val);
        return (
          <span
            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
              active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
            }`}
          >
            {active ? "Active" : "Inactive"}
          </span>
        );
      },
    },
  ];

  const renderActions = (row: ProductUI) => (
    <div className="flex gap-2">
      <Button
        variant="outlinePrimary"
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          setView((prev) => ({ ...prev, formOpen: true, editingProduct: row }));
        }}
      >
        Edit
      </Button>
      <Button
        variant={row.isActive ? "outlineDanger" : "outlineSecondary"}
        size="sm"
        disabled={isToggling}
        onClick={(e) => {
          e.stopPropagation();
          setView((prev) => ({ ...prev, statusTarget: row }));
        }}
      >
        {row.isActive ? "Deactivate" : "Activate"}
      </Button>
    </div>
  );

  const isTableLoading = isLoading || isFetching;
  const errorMessage = error
    ? (error as { data?: { message?: string } })?.data?.message || "Failed to load products."
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <h1 className="text-2xl font-semibold text-[var(--color-text-title)]">
          Products
        </h1>
        <Button
          variant="primary"
          onClick={() =>
            setView((prev) => ({ ...prev, formOpen: true, editingProduct: null }))
          }
        >
          Add Product
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          value={view.search}
          onChange={(e) =>
            setView((prev) => ({ ...prev, search: e.target.value, page: 1 }))
          }
          placeholder="Search products by name or code..."
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-full sm:w-80 focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={view.includeInactive}
            onChange={(e) =>
              setView((prev) => ({
                ...prev,
                includeInactive: e.target.checked,
                page: 1,
              }))
            }
            className="w-4 h-4 rounded border-gray-300"
          />
          Show inactive
        </label>
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-md shadow-sm">
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-[var(--color-neutral-20)] overflow-hidden">
        <Table
          columns={columns}
          data={products}
          loading={isTableLoading}
          actions={renderActions}
          emptyMessage="No products found."
        />

        {!isTableLoading && pagination.pages > 1 && (
          <Pagination
            currentPage={view.page}
            totalPages={pagination.pages}
            totalCount={pagination.total}
            itemsPerPage={itemsPerPage}
            onPageChange={(page) => setView((prev) => ({ ...prev, page }))}
          />
        )}
      </div>

      <ProductFormModal
        isOpen={view.formOpen}
        onClose={() =>
          setView((prev) => ({ ...prev, formOpen: false, editingProduct: null }))
        }
        onSubmit={handleSave}
        isSubmitting={isCreating || isUpdating}
        product={view.editingProduct}
      />

      <Modal
        isOpen={Boolean(view.statusTarget)}
        onClose={() => setView((prev) => ({ ...prev, statusTarget: null }))}
        header={
          <h2>
            {view.statusTarget?.isActive ? "Deactivate Product" : "Activate Product"}
          </h2>
        }
        width="440px"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">
            {view.statusTarget?.isActive
              ? `Deactivating "${view.statusTarget?.name}" hides it from new tenant assignments and blocks launches while preserving existing records.`
              : `Activating "${view.statusTarget?.name}" makes it available for assignment and launching again.`}
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button
              variant="outlineSecondary"
              onClick={() => setView((prev) => ({ ...prev, statusTarget: null }))}
              disabled={isToggling}
            >
              Cancel
            </Button>
            <Button
              variant={view.statusTarget?.isActive ? "danger" : "primary"}
              onClick={handleConfirmToggleStatus}
              disabled={isToggling}
            >
              {isToggling
                ? "Updating..."
                : view.statusTarget?.isActive
                ? "Deactivate"
                : "Activate"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Products;

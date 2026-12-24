import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/shared/components/Modal/Modal";
import Input from "@/shared/components/UI/Input/Input";
import Select from "@/shared/components/UI/Select/Select";
import Button from "@/shared/components/UI/Button/Button";
import {
  productFormSchema,
  type ProductFormValues,
} from "../schema/product.schema";
import type {
  ProductFormPayload,
  ProductUI,
} from "../types/product.types";

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: ProductFormPayload) => Promise<void>;
  isSubmitting: boolean;
  product?: ProductUI | null;
}

const getDefaultValues = (product?: ProductUI | null): ProductFormValues => ({
  name: product?.name ?? "",
  code: product?.code ?? "",
  description: product?.description ?? "",
  url: product?.url ?? "",
  launchType: product?.launchType ?? "redirect",
  launchMode: product?.launchMode ?? "sso",
  launchPathTemplate: product?.launchPathTemplate ?? "",
  requiresAppRole: product?.requiresAppRole ?? true,
  requiresTenantProvisioning: product?.requiresTenantProvisioning ?? true,
  provisioningProvider: product?.provisioningProvider ?? "FOODERP",
  provisioningEnvironment: product?.provisioningEnvironment ?? "DEV",
  isDefaultForTrial: product?.isDefaultForTrial ?? false,
  isExternal: product?.isExternal ?? true,
  displayOrder: product?.displayOrder ?? 0,
});

const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  product = null,
}) => {
  const isEdit = Boolean(product);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema) as never,
    values: getDefaultValues(product),
    mode: "onTouched",
  });

  const watchUrl = watch("url");
  const watchLaunchMode = watch("launchMode");
  const watchTemplate = watch("launchPathTemplate");
  const watchRequiresProvisioning = watch("requiresTenantProvisioning");

  const previewUrl = useMemo(() => {
    const cleanBase = (watchUrl || "").trim().replace(/\/+$/, "");
    if (!cleanBase) return "Configure a base URL to preview launch path";
    const cleanTemplate = (watchTemplate || "").trim();

    if (watchLaunchMode === "sso") {
      return `${cleanBase}${cleanTemplate || "/sso"}?code=<token>&returnUrl=<encoded>`;
    }
    if (watchLaunchMode === "direct_tenant") {
      return `${cleanBase}${cleanTemplate || "/{tenantId}"}`;
    }
    return `${cleanBase}${cleanTemplate}`;
  }, [watchUrl, watchLaunchMode, watchTemplate]);

  const handleFormSubmit = async (values: ProductFormValues) => {
    const payload: ProductFormPayload = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      description: values.description.trim(),
      url: values.url.trim().replace(/\/+$/, ""),
      launchType: values.launchType,
      launchMode: values.launchMode,
      launchPathTemplate: values.launchPathTemplate.trim() || null,
      requiresAppRole: values.requiresAppRole,
      requiresTenantProvisioning: values.requiresTenantProvisioning,
      provisioningProvider:
        values.requiresTenantProvisioning && values.provisioningProvider
          ? values.provisioningProvider
          : null,
      provisioningEnvironment:
        values.requiresTenantProvisioning && values.provisioningEnvironment
          ? values.provisioningEnvironment
          : null,
      isDefaultForTrial: values.isDefaultForTrial,
      isExternal: values.isExternal,
      displayOrder: values.displayOrder,
    };

    await onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      header={<h2>{isEdit ? "Edit Product" : "Add Product"}</h2>}
      width="620px"
    >
      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        className="flex flex-col gap-4 max-h-[75vh] overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Product Name"
            placeholder="e.g. Street Vendor"
            error={!!errors.name}
            helperText={errors.name?.message}
            disabled={isSubmitting}
            {...register("name")}
          />

          <Input
            label="Product Code"
            placeholder="e.g. STREET_VENDOR"
            error={!!errors.code}
            helperText={
              errors.code?.message ||
              (isEdit ? "Code is immutable after creation" : "Uppercase letters, numbers, underscores")
            }
            disabled={isSubmitting || isEdit}
            {...register("code")}
          />
        </div>

        <Input
          label="Description"
          placeholder="Brief description shown on the launcher card"
          error={!!errors.description}
          helperText={errors.description?.message}
          disabled={isSubmitting}
          {...register("description")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="Base URL"
              placeholder="https://example.vercel.app"
              error={!!errors.url}
              helperText={errors.url?.message}
              disabled={isSubmitting}
              {...register("url")}
            />
          </div>

          <Input
            type="number"
            label="Display Order"
            error={!!errors.displayOrder}
            helperText={errors.displayOrder?.message}
            disabled={isSubmitting}
            {...register("displayOrder")}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Launch Mode"
            options={[
              { label: "SSO (Launch Token)", value: "sso" },
              { label: "Direct Tenant Path", value: "direct_tenant" },
              { label: "Direct URL", value: "direct" },
            ]}
            error={!!errors.launchMode}
            helperText={errors.launchMode?.message}
            disabled={isSubmitting}
            {...register("launchMode")}
          />

          <Select
            label="Launch Type"
            options={[
              { label: "Same Tab Redirect", value: "redirect" },
              { label: "New Tab", value: "new_tab" },
              { label: "Iframe", value: "iframe" },
            ]}
            error={!!errors.launchType}
            helperText={errors.launchType?.message}
            disabled={isSubmitting}
            {...register("launchType")}
          />
        </div>

        <Input
          label="Launch Path Template (Optional)"
          placeholder={
            watchLaunchMode === "direct_tenant"
              ? "/street-vendor/{tenantId}"
              : "/sso"
          }
          error={!!errors.launchPathTemplate}
          helperText={
            errors.launchPathTemplate?.message ||
            "Relative path starting with '/'. Supports {tenantId}."
          }
          disabled={isSubmitting}
          {...register("launchPathTemplate")}
        />

        <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 break-all">
          <span className="font-semibold text-gray-700">Resolved URL Preview: </span>
          {previewUrl}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300"
              disabled={isSubmitting}
              {...register("requiresAppRole")}
            />
            Requires Operational Role
          </label>

          <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300"
              disabled={isSubmitting}
              {...register("requiresTenantProvisioning")}
            />
            Requires Tenant Provisioning
          </label>

          <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300"
              disabled={isSubmitting}
              {...register("isDefaultForTrial")}
            />
            Eligible for Trial Auto-Assign
          </label>

          <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300"
              disabled={isSubmitting}
              {...register("isExternal")}
            />
            External Application
          </label>
        </div>

        {watchRequiresProvisioning && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Provisioning Provider"
              options={[
                { label: "Select provider", value: "" },
                { label: "FOODERP", value: "FOODERP" },
              ]}
              error={!!errors.provisioningProvider}
              helperText={errors.provisioningProvider?.message}
              disabled={isSubmitting}
              {...register("provisioningProvider")}
            />

            <Select
              label="Provisioning Environment"
              options={[
                { label: "Select environment", value: "" },
                { label: "DEV", value: "DEV" },
                { label: "QA", value: "QA" },
                { label: "PROD (Future)", value: "PROD" },
              ]}
              error={!!errors.provisioningEnvironment}
              helperText={errors.provisioningEnvironment?.message}
              disabled={isSubmitting}
              {...register("provisioningEnvironment")}
            />
          </div>
        )}

        <div className="flex justify-end gap-3 mt-2 pt-4 border-t border-gray-100">
          <Button
            type="button"
            variant="outlineSecondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEdit ? "Update Product" : "Create Product"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ProductFormModal;

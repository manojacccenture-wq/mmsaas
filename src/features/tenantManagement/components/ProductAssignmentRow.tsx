import { useMemo } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import Select from "@/shared/components/UI/Select/Select";
import { useGetFoodErpRolesQuery } from "../api/tenantApi";
import type { ProductConfig } from "@/features/superadmin/types/product.types";

interface ProductAssignmentRowProps {
  product: ProductConfig;
  isSelected: boolean;
  selectedAppRole: string;
  onAppRoleChange: (productKey: string, role: string) => void;
  registerProps: UseFormRegisterReturn;
}

/**
 * Isolated row component so RTK Query hooks live at the top level of a React
 * component rather than inside `.map()`, satisfying the Rules of Hooks.
 *
 * Role dropdown visibility is driven strictly by `product.requiresAppRole`
 * from MongoDB — zero hardcoded product-code fallbacks.
 */
const ProductAssignmentRow = ({
  product,
  isSelected,
  selectedAppRole,
  onAppRoleChange,
  registerProps,
}: ProductAssignmentRowProps) => {
  const productKey = product._id || product.code;
  const requiresAppRole = product.requiresAppRole === true;

  const {
    data: operationalRoles,
    isLoading: isLoadingRoles,
    isError,
  } = useGetFoodErpRolesQuery(undefined, {
    skip: !(isSelected && requiresAppRole),
  });

  const dynamicRoleOptions = useMemo(() => {
    if (!operationalRoles) return [];
    return operationalRoles.map((role) => ({ value: role, label: role }));
  }, [operationalRoles]);

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          value={productKey}
          {...registerProps}
          className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
        />
        <span className="text-sm text-gray-800">{product.name}</span>
      </label>

      {isSelected && requiresAppRole && (
        <div className="ml-7">
          <Select
            label=""
            placeholder={
              isLoadingRoles
                ? "Loading roles..."
                : isError
                ? "Failed to load roles"
                : dynamicRoleOptions.length === 0
                ? "No roles available"
                : "Select Role"
            }
            options={dynamicRoleOptions}
            value={selectedAppRole}
            onChange={(e) => onAppRoleChange(productKey, e.target.value)}
            disabled={isLoadingRoles || isError || dynamicRoleOptions.length === 0}
          />
        </div>
      )}
    </div>
  );
};

export default ProductAssignmentRow;

import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import ProductLauncherCard from "./ProductLauncherCard";

interface ProductLauncherGridProps {
  products: Array<{
    code: string;
    name: string;
    description?: string;
    launchType?: "redirect" | "iframe" | "new_tab";
  }>;
  isExpired?: boolean;
}

const ProductLauncherGrid: React.FC<ProductLauncherGridProps> = ({ products, isExpired = false }) => {
  const navigate = useNavigate();
  const { tenantId } = useParams<{ tenantId: string }>();

  if (!products || products.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center mt-6">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">No Applications Available</h3>
        <p className="text-sm text-slate-400">Subscribe to a product to see it appear here.</p>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <h2 className="text-xl font-extrabold text-slate-800 mb-6">Your Applications</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductLauncherCard
            key={product.code}
            product={product}
            isExpired={isExpired}
            onLaunch={(code) => {
              if (!tenantId) return;
              navigate(`/app/${encodeURIComponent(tenantId)}/${encodeURIComponent(code)}`);
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default ProductLauncherGrid;

import { baseApi } from "@/app/store/api/baseApi";
import { get, post, put, patch } from "@/app/store/api/apiHelpers";
import type {
  ProductApiResponse,
  ProductFormPayload,
  AdminProductsQueryParams,
  AdminProductsApiResponse,
} from "@/features/superadmin/types/product.types";

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<{ success: boolean; data: ProductApiResponse[] }, void>({
      query: () => get("/v1/api/products")(),
      providesTags: ["Product"],
    }),
    getAdminProducts: builder.query<AdminProductsApiResponse, AdminProductsQueryParams | void>({
      query: (params) =>
        get("/v1/api/products/admin")({
          page: params?.page ?? 1,
          limit: params?.limit ?? 10,
          ...(params?.search ? { search: params.search } : {}),
          includeInactive: params?.includeInactive ?? true,
        }),
      providesTags: ["Product"],
    }),
    getProductById: builder.query<{ success: boolean; data: ProductApiResponse }, string>({
      query: (id) => get(`/v1/api/products/${id}`)(),
      providesTags: (_result, _error, id) => [{ type: "Product", id }],
    }),
    createProduct: builder.mutation<{ success: boolean; data: ProductApiResponse }, ProductFormPayload>({
      query: (data) => post("/v1/api/products")(data),
      invalidatesTags: ["Product"],
    }),
    updateProduct: builder.mutation<
      { success: boolean; data: ProductApiResponse },
      { id: string; data: Partial<Omit<ProductFormPayload, "code">> }
    >({
      query: ({ id, data }) => put(`/v1/api/products/${id}`)(data),
      invalidatesTags: ["Product"],
    }),
    toggleProductStatus: builder.mutation<
      { success: boolean; data: ProductApiResponse },
      { id: string; isActive: boolean }
    >({
      query: ({ id, isActive }) => patch(`/v1/api/products/${id}/status`)({ isActive }),
      invalidatesTags: ["Product"],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetAdminProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useToggleProductStatusMutation,
} = productApi;

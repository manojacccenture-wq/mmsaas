import { z } from "zod";

const httpUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be a valid http:// or https:// URL");

const launchPathTemplateSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    if (!val.startsWith("/")) return false;
    if (val.startsWith("//") || val.includes("\\")) return false;
    if (/\s/.test(val) || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) return false;
    return true;
  }, "Must start with a single '/' (no '//', scheme, or spaces)");

export const productFormSchema = z
  .object({
    name: z.string().trim().min(2, "Product name must be at least 2 characters").max(100),
    code: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine(
        (val) => /^[A-Z0-9_]{2,50}$/.test(val),
        "Code must be 2–50 uppercase letters, numbers, or underscores"
      ),
    description: z.string().trim().max(500),
    url: httpUrlSchema,
    launchType: z.enum(["redirect", "iframe", "new_tab"]),
    launchMode: z.enum(["sso", "direct_tenant", "direct"]),
    launchPathTemplate: launchPathTemplateSchema,
    requiresAppRole: z.boolean(),
    requiresTenantProvisioning: z.boolean(),
    provisioningProvider: z.enum(["", "FOODERP"]),
    provisioningEnvironment: z.enum(["", "DEV", "QA", "PROD"]),
    isDefaultForTrial: z.boolean(),
    isExternal: z.boolean(),
    displayOrder: z.coerce.number().int().min(0).max(9999),
  })
  .superRefine((data, ctx) => {
    if (data.requiresTenantProvisioning) {
      if (!data.provisioningProvider) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["provisioningProvider"],
          message: "Provider is required when tenant provisioning is enabled",
        });
      }
      if (!data.provisioningEnvironment) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["provisioningEnvironment"],
          message: "Environment is required when tenant provisioning is enabled",
        });
      }
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

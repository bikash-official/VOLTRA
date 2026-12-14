import { AUDIT_MODULE } from "./src/modules/audit";
import { BRAND_MODULE } from "./src/modules/brand";
import { CMS_MODULE } from "./src/modules/cms";
import { COMPARISON_MODULE } from "./src/modules/comparison";
import { FINANCE_OPS_MODULE } from "./src/modules/finance-ops";
import { INVENTORY_OPS_MODULE } from "./src/modules/inventory-ops";
import { MARKETING_MODULE } from "./src/modules/marketing";
import { MERCHANDISING_MODULE } from "./src/modules/merchandising";
import { PREBUILT_MODULE } from "./src/modules/prebuilt";
import { PROCUREMENT_MODULE } from "./src/modules/procurement";
import { RMA_MODULE } from "./src/modules/rma";
import { SUPPLIER_MODULE } from "./src/modules/supplier";
import { SUPPORT_MODULE } from "./src/modules/support";
import { WISHLIST_MODULE } from "./src/modules/wishlist";
import { REVIEW_MODULE } from "./src/modules/review";
import { ASSEMBLY_MODULE } from "./src/modules/assembly";
import { QUOTE_MODULE } from "./src/modules/quote";
import { APPROVAL_MODULE } from "./src/modules/approval";
import { COMPANY_MODULE } from "./src/modules/company";
import { getStripePaymentConfig } from "./src/lib/stripe-config";
import { loadEnv, defineConfig, Modules } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const stripeConfig = getStripePaymentConfig();
if (stripeConfig.enabled) {
  console.info("[voltra-payment] @medusajs/medusa/payment-stripe registered");
}

function normalizeOptionalEnv(value?: string): string {
  const trimmed = (value || "").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("replace_") ||
    lower.startsWith("your_") ||
    lower.startsWith("placeholder")
  ) {
    return "";
  }
  return trimmed;
}

const rawDatabaseUrl = process.env.DATABASE_URL || "";
const disableDbSsl =
  rawDatabaseUrl.includes("ssl_mode=disable") ||
  rawDatabaseUrl.includes("sslmode=disable") ||
  process.env.DATABASE_SSL === "false";

const requiresManagedDbSsl =
  !disableDbSsl &&
  Boolean(
    rawDatabaseUrl.includes("supabase.co") ||
      rawDatabaseUrl.includes("supabase.com") ||
      rawDatabaseUrl.includes("pooler.supabase.com") ||
      rawDatabaseUrl.includes("sslmode=require") ||
      rawDatabaseUrl.includes("sslmode=verify-full") ||
      process.env.NODE_ENV === "production"
  );

// pg-connection-string v2 treats bare `sslmode=require` as `verify-full`, which rejects
// Supabase Pooler intermediate certs with SELF_SIGNED_CERT_IN_CHAIN unless `uselibpqcompat=true`.
const resolvedDatabaseUrl =
  requiresManagedDbSsl &&
  rawDatabaseUrl.includes("sslmode=require") &&
  !rawDatabaseUrl.includes("uselibpqcompat=true")
    ? rawDatabaseUrl.replace("sslmode=require", "uselibpqcompat=true&sslmode=require")
    : rawDatabaseUrl;

const redisUrl = normalizeOptionalEnv(process.env.REDIS_URL);
const isTlsRedis = redisUrl.startsWith("rediss://");

// Storage provider: prefers Supabase Storage (S3-compatible endpoint) when configured,
// and falls back seamlessly to AWS S3 (IAM role or access keys).
const supabaseStorageEndpoint = normalizeOptionalEnv(
  process.env.SUPABASE_STORAGE_ENDPOINT || process.env.S3_ENDPOINT
);
const supabaseStorageAccessKey = normalizeOptionalEnv(
  process.env.SUPABASE_STORAGE_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID
);
const supabaseStorageSecretKey = normalizeOptionalEnv(
  process.env.SUPABASE_STORAGE_SECRET_ACCESS_KEY ||
    process.env.S3_SECRET_ACCESS_KEY
);
const useSupabaseStorage = Boolean(
  supabaseStorageEndpoint &&
    supabaseStorageAccessKey &&
    supabaseStorageSecretKey &&
    normalizeOptionalEnv(
      process.env.SUPABASE_STORAGE_BUCKET || process.env.S3_BUCKET_NAME
    ) &&
    normalizeOptionalEnv(
      process.env.SUPABASE_STORAGE_PUBLIC_URL || process.env.S3_FILE_URL
    )
);

const activeFileBucket = useSupabaseStorage
  ? normalizeOptionalEnv(
      process.env.SUPABASE_STORAGE_BUCKET || process.env.S3_BUCKET_NAME
    )
  : normalizeOptionalEnv(process.env.S3_BUCKET_NAME);
const activeFileUrl = useSupabaseStorage
  ? normalizeOptionalEnv(
      process.env.SUPABASE_STORAGE_PUBLIC_URL || process.env.S3_FILE_URL
    )
  : normalizeOptionalEnv(process.env.S3_FILE_URL);

const isLocalHttpBackend =
  process.env.MEDUSA_BACKEND_URL?.startsWith("http://") ?? false;

const isHttpsProd =
  process.env.NODE_ENV === "production" &&
  (process.env.MEDUSA_BACKEND_URL?.startsWith("https://") ?? false);

if (isHttpsProd) {
  for (const [key, val] of [
    ["STORE_CORS", process.env.STORE_CORS],
    ["ADMIN_CORS", process.env.ADMIN_CORS],
    ["AUTH_CORS", process.env.AUTH_CORS],
  ] as const) {
    if (!val || val.includes("*")) {
      throw new Error(
        `Security policy violation: ${key} must be an explicit allow-list (no '*' wildcards) in HTTPS production.`
      );
    }
  }
}

const explicitAdminCookieSecure = normalizeOptionalEnv(
  process.env.ADMIN_SESSION_COOKIE_SECURE
).toLowerCase();
const adminSessionCookieSecure =
  explicitAdminCookieSecure === "false"
    ? false
    : explicitAdminCookieSecure === "true"
    ? true
    : !isLocalHttpBackend;

const adminBackendUrl =
  normalizeOptionalEnv(process.env.MEDUSA_ADMIN_BACKEND_URL) ||
  normalizeOptionalEnv(process.env.MEDUSA_BACKEND_URL);

module.exports = defineConfig({
  ...(adminBackendUrl
    ? {
        admin: {
          backendUrl: adminBackendUrl,
        },
      }
    : {}),
  projectConfig: {
    databaseUrl: resolvedDatabaseUrl,
    ...(redisUrl ? { redisUrl } : {}),
    ...(disableDbSsl
      ? { databaseDriverOptions: { connection: { ssl: false } } }
      : requiresManagedDbSsl
      ? {
          databaseDriverOptions: {
            connection: { ssl: { rejectUnauthorized: false } },
          },
        }
      : {}),
    cookieOptions: adminSessionCookieSecure
      ? { secure: true, sameSite: "lax", httpOnly: true }
      : { secure: false, sameSite: "lax", httpOnly: true },
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  modules: {
    [COMPANY_MODULE]: {
      resolve: "./modules/company",
    },
    [QUOTE_MODULE]: {
      resolve: "./modules/quote",
    },
    [APPROVAL_MODULE]: {
      resolve: "./modules/approval",
    },
    [ASSEMBLY_MODULE]: {
      resolve: "./modules/assembly",
    },
    [REVIEW_MODULE]: {
      resolve: "./modules/review",
    },
    [WISHLIST_MODULE]: {
      resolve: "./modules/wishlist",
    },
    [MERCHANDISING_MODULE]: {
      resolve: "./modules/merchandising",
    },
    [AUDIT_MODULE]: {
      resolve: "./modules/audit",
    },
    [SUPPLIER_MODULE]: {
      resolve: "./modules/supplier",
    },
    [PROCUREMENT_MODULE]: {
      resolve: "./modules/procurement",
    },
    [INVENTORY_OPS_MODULE]: {
      resolve: "./modules/inventory-ops",
    },
    [RMA_MODULE]: {
      resolve: "./modules/rma",
    },
    [SUPPORT_MODULE]: {
      resolve: "./modules/support",
    },
    [FINANCE_OPS_MODULE]: {
      resolve: "./modules/finance-ops",
    },
    [CMS_MODULE]: {
      resolve: "./modules/cms",
    },
    [MARKETING_MODULE]: {
      resolve: "./modules/marketing",
    },
    [BRAND_MODULE]: {
      resolve: "./modules/brand",
    },
    [PREBUILT_MODULE]: {
      resolve: "./modules/prebuilt",
    },
    [COMPARISON_MODULE]: {
      resolve: "./modules/comparison",
    },
    ...(redisUrl
      ? {
          [Modules.CACHE]: {
            resolve: "@medusajs/medusa/cache-redis",
            options: {
              redisUrl,
              ...(isTlsRedis
                ? { redisOptions: { tls: {}, maxRetriesPerRequest: null } }
                : {}),
            },
          },
          [Modules.EVENT_BUS]: {
            resolve: "@medusajs/medusa/event-bus-redis",
            options: {
              redisUrl,
              ...(isTlsRedis
                ? { redisOptions: { tls: {}, maxRetriesPerRequest: null } }
                : {}),
            },
          },
        }
      : {}),
    ...(activeFileBucket && activeFileUrl
      ? {
          [Modules.FILE]: {
            resolve: "@medusajs/medusa/file",
            options: {
              providers: [
                {
                  resolve: "@medusajs/medusa/file-s3",
                  id: "s3",
                  options: {
                    file_url: activeFileUrl,
                    bucket: activeFileBucket,
                    region:
                      normalizeOptionalEnv(process.env.SUPABASE_STORAGE_REGION) ||
                      process.env.S3_REGION ||
                      "ap-southeast-2",
                    prefix: useSupabaseStorage ? "" : "media/",
                    ...(useSupabaseStorage
                      ? {
                          endpoint: supabaseStorageEndpoint,
                          authentication_method: "access-key",
                          access_key_id: supabaseStorageAccessKey,
                          secret_access_key: supabaseStorageSecretKey,
                          additional_client_config: {
                            forcePathStyle: true,
                          },
                        }
                      : {
                          authentication_method: supabaseStorageAccessKey
                            ? "access-key"
                            : "s3-iam-role",
                          ...(supabaseStorageAccessKey &&
                          supabaseStorageSecretKey
                            ? {
                                access_key_id: supabaseStorageAccessKey,
                                secret_access_key: supabaseStorageSecretKey,
                              }
                            : {}),
                          ...(process.env.S3_FORCE_PATH_STYLE === "true"
                            ? {
                                additional_client_config: {
                                  forcePathStyle: true,
                                },
                              }
                            : {}),
                        }),
                    acl: false,
                  },
                },
              ],
            },
          },
        }
      : {}),
    ...(stripeConfig.enabled
      ? {
          [Modules.PAYMENT]: {
            resolve: "@medusajs/medusa/payment",
            options: {
              providers: [
                {
                  // Registers pp_stripe_stripe alongside Medusa's built-in
                  // pp_system_default provider whenever real Stripe keys exist.
                  resolve: "@medusajs/medusa/payment-stripe",
                  id: "stripe",
                  options: {
                    apiKey: stripeConfig.apiKey!,
                    ...(stripeConfig.webhookSecret
                      ? { webhookSecret: stripeConfig.webhookSecret }
                      : {}),
                    automaticPaymentMethods: true,
                  },
                },
              ],
            },
          },
        }
      : {}),
  },
});

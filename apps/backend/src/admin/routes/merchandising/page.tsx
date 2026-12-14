import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Sparkles } from "@medusajs/icons";
import { Container, Heading, Tabs, Text, Toaster } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../../lib/client";
import { AnnouncementsManager } from "./components/announcements-manager";
import { BundlesManager } from "./components/bundles-manager";
import { CampaignsManager } from "./components/campaigns-manager";
import { ConditionsManager } from "./components/conditions-manager";
import { SectionsManager } from "./components/sections-manager";
import type { AdminCollectionOption, AdminVariantOption } from "./types";

const MerchandisingAdminPage = () => {
  const { data: collectionsData } = useQuery({
    queryKey: ["admin-merchandising-collections-lookup"],
    queryFn: () =>
      sdk.admin.productCollection.list({ limit: 100 }) as Promise<{
        collections: AdminCollectionOption[];
      }>,
  });

  const { data: productsData } = useQuery({
    queryKey: ["admin-merchandising-products-lookup"],
    queryFn: () =>
      sdk.admin.product.list({
        limit: 100,
        fields: "id,title,variants.id,variants.title,variants.sku,variants.prices.*",
      }) as Promise<{ products: any[] }>,
  });

  const collections = collectionsData?.collections ?? [];
  const variants: AdminVariantOption[] = [];
  for (const product of productsData?.products ?? []) {
    for (const v of product.variants ?? []) {
      const prices = v.prices ?? [];
      const aud =
        prices.find((p: any) => String(p.currency_code).toLowerCase() === "aud") ??
        prices[0];
      variants.push({
        id: v.id,
        title: v.title || "Default",
        sku: v.sku ?? null,
        productTitle: product.title,
        unitPriceAud: Number(aud?.amount ?? 0),
        metadata: v.metadata ?? null,
      });
    }
  }

  return (
    <>
      <Container className="flex flex-col p-0 overflow-hidden">
        <div
          className="p-6 text-white flex items-center justify-between gap-4 flex-wrap border-b"
          style={{
            background:
              "linear-gradient(135deg, #0F172A 0%, #111827 60%, #1E293B 100%)",
            borderColor: "rgba(6, 182, 212, 0.3)",
          }}
        >
          <div>
            <p
              className="font-mono text-[11px] uppercase tracking-[0.16em] font-semibold mb-1"
              style={{ color: "#22D3EE" }}
            >
              CoreWave Merchandising Engine
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Homepage, Campaigns, Bundles &amp; Announcements
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Manage live storefront blocks, timed Flash Deals, multi-SKU
              bundles, and Open Box / Refurbished condition grades with zero
              redeploy.
            </Text>
          </div>
        </div>

        <div className="p-6">
          <Tabs defaultValue="sections">
            <Tabs.List className="mb-6">
              <Tabs.Trigger value="sections" data-testid="tab-merch-sections">
                Homepage Sections
              </Tabs.Trigger>
              <Tabs.Trigger value="campaigns" data-testid="tab-merch-campaigns">
                Campaigns
              </Tabs.Trigger>
              <Tabs.Trigger value="bundles" data-testid="tab-merch-bundles">
                Bundle Builder
              </Tabs.Trigger>
              <Tabs.Trigger
                value="announcements"
                data-testid="tab-merch-announcements"
              >
                Announcements
              </Tabs.Trigger>
              <Tabs.Trigger
                value="conditions"
                data-testid="tab-merch-conditions"
              >
                Condition Grading
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="sections">
              <SectionsManager collections={collections} />
            </Tabs.Content>

            <Tabs.Content value="campaigns">
              <CampaignsManager collections={collections} />
            </Tabs.Content>

            <Tabs.Content value="bundles">
              <BundlesManager variants={variants} />
            </Tabs.Content>

            <Tabs.Content value="announcements">
              <AnnouncementsManager />
            </Tabs.Content>

            <Tabs.Content value="conditions">
              <ConditionsManager variants={variants} />
            </Tabs.Content>
          </Tabs>
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Merchandising",
  icon: Sparkles,
});

export default MerchandisingAdminPage;

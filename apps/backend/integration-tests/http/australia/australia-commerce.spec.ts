import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import initial_data_seed from "../../../src/migration-scripts/initial-data-seed";
import {
  evaluateAuCartShippingContext,
  getAuShippingZone,
  isClickAndCollectPostcodeEligible,
  isValidAustralianPostcode,
} from "../../../src/utils/au-shipping-rules";
import { generateStoreHeaders } from "../../utils/store";

jest.setTimeout(120 * 1000);

medusaIntegrationTestRunner({
  env: {
    JWT_SECRET: "supersecret",
    MEDUSA_BACKEND_URL: "http://localhost:9000",
  },
  testSuite: ({ api, getContainer }) => {
    let storeHeaders: { headers: Record<string, string> };
    let container: any;

    beforeEach(async () => {
      container = getContainer();
      await initial_data_seed({ container });

      const apiKeyModule = container.resolve(Modules.API_KEY);
      const [publishableKey] = await apiKeyModule.listApiKeys({
        type: "publishable",
      });
      storeHeaders = generateStoreHeaders({ publishableKey });
    });

    describe("Australian Postcode & Delivery Rules (Unit)", () => {
      it("classifies AU postcodes into metro, regional, remote, and pickup zones", () => {
        expect(isValidAustralianPostcode("2000")).toBe(true);
        expect(isValidAustralianPostcode("0800")).toBe(true);
        expect(isValidAustralianPostcode("0100")).toBe(false);
        expect(isValidAustralianPostcode("200")).toBe(false);

        expect(getAuShippingZone("2000", "au")).toBe("metro");
        expect(getAuShippingZone("3000", "au")).toBe("metro");
        expect(getAuShippingZone("2800", "au")).toBe("regional");
        expect(getAuShippingZone("2899", "au")).toBe("remote");
        expect(getAuShippingZone("6751", "au")).toBe("remote");

        expect(isClickAndCollectPostcodeEligible("2000", "au")).toBe(true);
        expect(isClickAndCollectPostcodeEligible("2150", "au")).toBe(true);
        expect(isClickAndCollectPostcodeEligible("3000", "au")).toBe(false);

        const outOfStockPickup = evaluateAuCartShippingContext(
          {
            shipping_address: { country_code: "au", postal_code: "2000" },
            items: [
              {
                quantity: 1,
                variant: {
                  manage_inventory: true,
                  allow_backorder: false,
                  inventory_items: [
                    {
                      required_quantity: 1,
                      inventory: {
                        location_levels: [
                          {
                            location_id: "sloc_sydney",
                            stocked_quantity: 0,
                            reserved_quantity: 0,
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          },
          "sloc_sydney"
        );
        expect(outOfStockPickup.click_and_collect_eligible).toBe("false");
      });
    });

    describe("Australia Region, Catalogue, Inventory, GST & Shipping", () => {
      it("seeds Australia region (AUD, automatic_taxes), 14 categories, tax-inclusive AUD pricing, and Sydney warehouse stock", async () => {
        const {
          data: { regions },
        } = await api.get("/store/regions", storeHeaders);

        const auRegion = regions.find((r: any) => r.name === "Australia");
        expect(auRegion).toBeDefined();
        expect(auRegion.currency_code).toBe("aud");
        expect(auRegion.countries.map((c: any) => c.iso_2)).toContain("au");

        const query = container.resolve(ContainerRegistrationKeys.QUERY);
        const {
          data: [regionRow],
        } = await query.graph({
          entity: "region",
          fields: ["id", "automatic_taxes"],
          filters: { id: auRegion.id },
        });
        expect(regionRow.automatic_taxes).toBe(true);

        const {
          data: { product_categories },
        } = await api.get(
          "/store/product-categories?limit=50",
          storeHeaders
        );
        expect(product_categories.length).toBeGreaterThanOrEqual(14);
        const categoryHandles = product_categories.map((c: any) => c.handle);
        for (const expected of [
          "cpus",
          "gpus",
          "motherboards",
          "ram",
          "ssds",
          "hdds",
          "gaming-pcs",
          "laptops",
          "monitors",
          "cooling",
          "cases",
          "power-supplies",
          "peripherals",
          "networking",
        ]) {
          expect(categoryHandles).toContain(expected);
        }

        const {
          data: { products },
        } = await api.get(
          `/store/products?region_id=${auRegion.id}&limit=50&fields=*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,+metadata`,
          storeHeaders
        );

        const cpu = products.find(
          (p: any) => p.handle === "cw-test-cpu-nova-x8-am5"
        );
        expect(cpu).toBeDefined();
        expect(cpu.metadata?.brand).toBe("CoreWave Silicon (Test)");

        const boxVariant = cpu.variants.find(
          (v: any) => v.sku === "CW-CPU-NX8-BOX"
        );
        expect(boxVariant.calculated_price.currency_code).toBe("aud");
        expect(boxVariant.calculated_price.calculated_amount).toBe(549);
        expect(
          boxVariant.calculated_price.is_calculated_price_tax_inclusive
        ).toBe(true);
        expect(boxVariant.manage_inventory).toBe(true);
        expect(boxVariant.inventory_quantity).toBe(24);

        const hdd = products.find(
          (p: any) => p.handle === "cw-test-hdd-vaultnas-8tb"
        );
        const oosVariant = hdd.variants.find(
          (v: any) => v.sku === "CW-HDD-VNAS-12TB"
        );
        expect(oosVariant.inventory_quantity).toBe(0);
      });

      it("calculates 10% backend GST on standard hardware and 0% GST on GST-Exempt product types", async () => {
        const {
          data: { regions },
        } = await api.get("/store/regions", storeHeaders);
        const auRegion = regions.find((r: any) => r.name === "Australia");

        const {
          data: { products },
        } = await api.get(
          `/store/products?region_id=${auRegion.id}&limit=50`,
          storeHeaders
        );
        const cpu = products.find(
          (p: any) => p.handle === "cw-test-cpu-nova-x8-am5"
        );
        const exemptVoucher = products.find(
          (p: any) => p.handle === "cw-test-gst-exempt-diagnostic-voucher"
        );

        const cpuBox = cpu.variants.find(
          (v: any) => v.sku === "CW-CPU-NX8-BOX"
        );
        const voucherVar = exemptVoucher.variants[0];

        const {
          data: { cart },
        } = await api.post(
          "/store/carts",
          {
            region_id: auRegion.id,
            email: "buyer@corewave.local",
            shipping_address: {
              first_name: "Alex",
              last_name: "Buyer",
              address_1: "100 George St",
              city: "Sydney",
              province: "AU-NSW",
              postal_code: "2000",
              country_code: "au",
              phone: "0400000000",
            },
            items: [{ variant_id: cpuBox.id, quantity: 1 }],
          },
          storeHeaders
        );

        expect(cart.currency_code).toBe("aud");
        expect(cart.total).toBe(549);
        // 10% GST included in $549.00 = 549 * 10 / 110 = 49.91
        expect(cart.tax_total).toBeCloseTo(49.91, 1);
        expect(cart.item_subtotal).toBeCloseTo(499.09, 1);

        // Add GST-Exempt $100 item -> total becomes $649, GST stays ~$49.91
        const {
          data: { cart: updatedCart },
        } = await api.post(
          `/store/carts/${cart.id}/line-items`,
          { variant_id: voucherVar.id, quantity: 1 },
          storeHeaders
        );

        expect(updatedCart.total).toBe(649);
        expect(updatedCart.tax_total).toBeCloseTo(49.91, 1);
      });

      it("evaluates AU shipping eligibility for Sydney Click & Collect, Metro free threshold, Regional, and Remote postcodes", async () => {
        const {
          data: { regions },
        } = await api.get("/store/regions", storeHeaders);
        const auRegion = regions.find((r: any) => r.name === "Australia");

        const {
          data: { products },
        } = await api.get(
          `/store/products?region_id=${auRegion.id}&limit=50`,
          storeHeaders
        );
        const ssd = products.find(
          (p: any) => p.handle === "cw-test-ssd-velocity-nvme"
        );
        const ssd1Tb = ssd.variants.find(
          (v: any) => v.sku === "CW-SSD-VP4-1TB"
        );

        // 1) Sydney Metro (2000) with $139 item (< $199 free shipping threshold)
        const {
          data: { cart },
        } = await api.post(
          "/store/carts",
          {
            region_id: auRegion.id,
            shipping_address: {
              first_name: "Alex",
              last_name: "Sydney",
              address_1: "100 George St",
              city: "Sydney",
              province: "AU-NSW",
              postal_code: "2000",
              country_code: "au",
            },
            items: [{ variant_id: ssd1Tb.id, quantity: 1 }],
          },
          storeHeaders
        );

        const {
          data: { shipping_options: sydneyOptions },
        } = await api.get(
          `/store/shipping-options?cart_id=${cart.id}`,
          storeHeaders
        );
        const sydneyNames = sydneyOptions.map((o: any) => o.name);
        expect(sydneyNames).toContain(
          "Standard Shipping — Metro AU (Dev Placeholder)"
        );
        expect(sydneyNames).toContain(
          "Express Shipping — AU Metro & Regional (Dev Placeholder)"
        );
        expect(sydneyNames).toContain(
          "Click & Collect — Sydney Development Warehouse (Dev Placeholder)"
        );
        expect(sydneyNames).not.toContain(
          "Standard Shipping — Regional & Remote AU (Dev Placeholder)"
        );

        const metroStandard = sydneyOptions.find((o: any) =>
          o.name.includes("Metro AU")
        );
        expect(metroStandard.amount).toBe(12);

        const {
          data: { prices: freeShippingPrices },
        } = await api.get(
          `/store/free-shipping/prices?cart_id=${cart.id}`,
          storeHeaders
        );
        expect(freeShippingPrices.length).toBeGreaterThan(0);
        expect(freeShippingPrices[0].target_amount).toBe(199);
        expect(freeShippingPrices[0].target_reached).toBe(false);

        // 2) Increase qty to 2 ($278 >= $199) -> Metro Standard becomes $0
        await api.post(
          `/store/carts/${cart.id}/line-items/${cart.items[0].id}`,
          { quantity: 2 },
          storeHeaders
        );
        const {
          data: { shipping_options: freeMetroOptions },
        } = await api.get(
          `/store/shipping-options?cart_id=${cart.id}`,
          storeHeaders
        );
        expect(
          freeMetroOptions.find((o: any) => o.name.includes("Metro AU")).amount
        ).toBe(0);

        // 3) Change postcode to Regional NSW (2800) -> Click & Collect excluded, Regional Standard ($18) + Express ($24) shown
        await api.post(
          `/store/carts/${cart.id}`,
          {
            shipping_address: {
              first_name: "Alex",
              last_name: "Regional",
              address_1: "10 Summer St",
              city: "Orange",
              province: "AU-NSW",
              postal_code: "2800",
              country_code: "au",
            },
          },
          storeHeaders
        );

        const {
          data: { shipping_options: regionalOptions },
        } = await api.get(
          `/store/shipping-options?cart_id=${cart.id}`,
          storeHeaders
        );
        const regionalNames = regionalOptions.map((o: any) => o.name);
        expect(regionalNames).toContain(
          "Standard Shipping — Regional & Remote AU (Dev Placeholder)"
        );
        expect(regionalNames).toContain(
          "Express Shipping — AU Metro & Regional (Dev Placeholder)"
        );
        expect(regionalNames).not.toContain(
          "Click & Collect — Sydney Development Warehouse (Dev Placeholder)"
        );

        // 4) Change postcode to Remote (2899) -> Express excluded
        await api.post(
          `/store/carts/${cart.id}`,
          {
            shipping_address: {
              first_name: "Alex",
              last_name: "Remote",
              address_1: "1 Island Rd",
              city: "Norfolk Island",
              province: "AU-NSW",
              postal_code: "2899",
              country_code: "au",
            },
          },
          storeHeaders
        );

        const {
          data: { shipping_options: remoteOptions },
        } = await api.get(
          `/store/shipping-options?cart_id=${cart.id}`,
          storeHeaders
        );
        const remoteNames = remoteOptions.map((o: any) => o.name);
        expect(remoteNames).toContain(
          "Standard Shipping — Regional & Remote AU (Dev Placeholder)"
        );
        expect(remoteNames).not.toContain(
          "Express Shipping — AU Metro & Regional (Dev Placeholder)"
        );
      });

      it("indexes products in AUD with SKU, MPN, and brand fields for /store/search", async () => {
        // Trigger catch-up search indexing for the newly seeded products
        const searchModule = container.resolve(Modules.SEARCH) as any;
        await searchModule.reindex({ index: "product" });

        const searchRes = await api.post(
          "/store/search",
          {
            entity: "product",
            filters: {
              q: "CW-GPU-APX16-GR",
            },
          },
          storeHeaders
        );

        expect(searchRes.status).toBe(200);
        const hits =
          searchRes.data?.results?.[0]?.hits ?? searchRes.data?.hits ?? [];
        expect(hits.length).toBeGreaterThan(0);
        const doc = hits[0].document ?? hits[0];
        expect(doc.min_price_aud).toBe(1299);
        expect(doc.brand).toBe("CoreWave Graphics (Test)");
        expect(doc.skus).toContain("CW-GPU-APX16-GR");
        expect(doc.mpns).toContain("CW-GPU-APX16-GR");
      });
    });
  },
});

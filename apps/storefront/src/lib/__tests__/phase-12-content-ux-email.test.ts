import assert from "node:assert/strict"
import path from "node:path"
import { createJiti } from "jiti"
import { resolvePriceDrop } from "../util/price-history"
import {
  buildBreadcrumbStructuredData,
  buildFaqStructuredData,
  buildOrganizationStructuredData,
  buildProductStructuredData,
} from "../util/product-structured-data"
import {
  MAX_RECENTLY_VIEWED,
  parseRecentlyViewed,
  upsertRecentlyViewed,
} from "../util/recently-viewed"
import { FAQ_ITEMS } from "../util/editorial-content"

async function run() {
  const jitiJsx = createJiti(__filename, { jsx: true })
  const emailMod = (await jitiJsx.import(
    path.resolve(__dirname, "../../../../backend/src/emails/index.ts")
  )) as {
    renderVOLTRAEmail: (payload: any) => Promise<{
      subject: string
      html: string
      text: string
    }>
  }
  const { renderVOLTRAEmail } = emailMod

  // 1. React Email templates (Order Confirmation, Shipping Notice, RMA Update, Quote Approval)
  const orderEmail = await renderVOLTRAEmail({
    template: "order-confirmation",
    props: {
      customerName: "Alex Chen",
      orderNumber: "VT-1042",
      orderDateAu: "14 Dec 2026",
      items: [
        {
          title: "VOLTRA Test CPU — Nova X8 8-Core AM5 Processor",
          sku: "VT-CPU-NX8-BOX",
          quantity: 1,
          unitPriceAud: 549,
        },
      ],
      subtotalAud: 549,
      shippingAud: 0,
      gstAud: 49.91,
      totalAud: 549,
      shippingMethod: "Standard Metro",
      shippingAddressLines: [
        "Alex Chen",
        "15 Lidcombe Way, Sydney NSW 2141",
      ],
      isCustomPcBuild: true,
      orderUrl: "https://voltra.com.au/au/account/orders/ord_1042",
    },
  })
  assert.match(orderEmail.subject, /VT-1042/)
  assert.match(orderEmail.html, /VOLTRA/)
  assert.match(orderEmail.html, /15 Lidcombe Way/)
  assert.match(orderEmail.html, /6-point QC/)
  assert.match(orderEmail.html, /Australian Consumer Law/)
  assert.ok(!orderEmail.html.includes("undefined"))
  assert.ok(orderEmail.text.length > 50)

  const shipEmail = await renderVOLTRAEmail({
    template: "shipping-notice",
    props: {
      customerName: "Alex Chen",
      orderNumber: "VT-1042",
      carrierName: "AusPost eParcel",
      trackingNumber: "AP987654321AU",
      trackingUrl: "https://auspost.com.au/mypost/track/#/details/AP987654321AU",
      estimatedDeliveryWindow: "2–3 business days",
      destinationPostcode: "2000",
      orderUrl: "https://voltra.com.au/au/account/orders/ord_1042",
    },
  })
  assert.match(shipEmail.html, /AP987654321AU/)
  assert.match(shipEmail.html, /VOLTRA Sydney Hub/)

  const rmaEmail = await renderVOLTRAEmail({
    template: "rma-update",
    props: {
      customerName: "Alex Chen",
      rmaNumber: "RMA-2026-009",
      orderNumber: "VT-1042",
      statusLabel: "Approved for Replacement",
      productTitle: "VOLTRA Test GPU — Pulse 8GB",
      serialNumber: "SN-GPU-88421",
      technicianNote: "Verified fan bearing rattle on Sydney test bench.",
      nextStepInstruction: "Replacement unit dispatches within 1 business day.",
      rmaPortalUrl: "https://voltra.com.au/au/account/rma",
    },
  })
  assert.match(rmaEmail.html, /RMA-2026-009/)
  assert.match(rmaEmail.html, /SN-GPU-88421/)

  const quoteEmail = await renderVOLTRAEmail({
    template: "quote-approval",
    props: {
      recipientName: "Jordan Patel",
      companyName: "VOLTRA Partner IT Pty Ltd",
      quoteNumber: "Q-2026-014",
      approvedByName: "Procurement Director",
      itemCount: 4,
      subtotalExclGstAud: 5000,
      gstAud: 500,
      totalInclGstAud: 5500,
      validUntilAu: "28 Dec 2026",
      spendingLimitNote: "Within $50,000 AUD monthly company spending limit.",
      quoteUrl: "https://voltra.com.au/au/account/quotes/details/q_14",
    },
  })
  assert.match(quoteEmail.html, /VOLTRA Partner IT Pty Ltd/)
  assert.match(quoteEmail.html, /authorised/i)
  assert.match(quoteEmail.html, /5,500\.00/)

  // 2. Schema.org Structured Data Depth (Organization, FAQPage, BreadcrumbList, Product + Reviews)
  const org = buildOrganizationStructuredData({ origin: "https://voltra.com.au" })
  assert.equal(org["@type"], "Organization")
  assert.equal(org.areaServed.name, "Australia")
  assert.equal(org.contactPoint[0].availableLanguage[0], "en-AU")

  const faq = buildFaqStructuredData(FAQ_ITEMS)
  assert.equal(faq["@type"], "FAQPage")
  assert.equal(faq.mainEntity.length, FAQ_ITEMS.length)

  const crumbs = buildBreadcrumbStructuredData([
    { name: "Home", url: "https://voltra.com.au/au" },
    { name: "Hardware Catalogue", url: "https://voltra.com.au/au/store" },
  ])
  assert.equal(crumbs["@type"], "BreadcrumbList")
  assert.equal(crumbs.itemListElement[1].position, 2)

  const mockProduct: any = {
    id: "prod_1",
    title: "VOLTRA Test GPU — Pulse 8GB",
    handle: "vt-test-gpu-pulse-8gb",
    description: "Compact 245 mm 8 GB GPU.",
    thumbnail: "https://voltra.com.au/static/voltra-gpu.svg",
    metadata: { brand: "VOLTRA Graphics", mpn: "VT-GPU-PLS8" },
    categories: [{ name: "GPUs" }],
    variants: [
      {
        id: "var_1",
        title: "Matte Black",
        sku: "VT-GPU-PLS8-BK",
        manage_inventory: false,
        calculated_price: {
          calculated_amount: 549,
          is_calculated_price_tax_inclusive: true,
        },
      },
    ],
  }
  const mockRegion: any = { id: "reg_au", currency_code: "aud", metadata: {} }

  const prodWithoutReviews = buildProductStructuredData({
    product: mockProduct,
    region: mockRegion,
    countryCode: "au",
    productUrl: "https://voltra.com.au/au/products/vt-test-gpu-pulse-8gb",
    approvedReviews: { count: 0, average_rating: null, reviews: [] },
  }) as any
  assert.equal(prodWithoutReviews.brand.name, "VOLTRA Graphics")
  assert.equal(prodWithoutReviews.mpn, "VT-GPU-PLS8")
  assert.equal(prodWithoutReviews.aggregateRating, undefined)

  const prodWithReviews = buildProductStructuredData({
    product: mockProduct,
    region: mockRegion,
    countryCode: "au",
    productUrl: "https://voltra.com.au/au/products/vt-test-gpu-pulse-8gb",
    approvedReviews: {
      count: 2,
      average_rating: 4.5,
      reviews: [
        {
          id: "rev_1",
          author_name: "Sam",
          rating: 5,
          title: "Quiet in mATX",
          body: "Runs cool at 64C under load.",
          created_at: "2026-12-10T00:00:00Z",
        },
      ],
    },
  }) as any
  assert.equal(prodWithReviews.aggregateRating.ratingValue, 4.5)
  assert.equal(prodWithReviews.aggregateRating.reviewCount, 2)
  assert.equal(prodWithReviews.review.length, 1)

  // 3. Price History Indicator ("Was $X")
  const dropFromMeta = resolvePriceDrop({
    currentAmount: 549,
    previousPriceMeta: 629,
    currencyCode: "aud",
  })
  assert.equal(dropFromMeta.hasDrop, true)
  assert.equal(dropFromMeta.wasAmount, 629)
  assert.equal(dropFromMeta.savingsAmount, 80)
  assert.equal(dropFromMeta.discountPercent, 13)
  assert.match(dropFromMeta.formattedWasPrice || "", /629/)

  const noDrop = resolvePriceDrop({
    currentAmount: 549,
    previousPriceMeta: 499,
    currencyCode: "aud",
  })
  assert.equal(noDrop.hasDrop, false)

  // 4. Recently Viewed Products store
  let list = parseRecentlyViewed(null)
  for (let i = 1; i <= 10; i++) {
    list = upsertRecentlyViewed(
      list,
      {
        id: `prod_${i}`,
        handle: `h-${i}`,
        title: `Hardware ${i}`,
        brand: "VOLTRA",
        thumbnail: null,
        sku: `SKU-${i}`,
        formattedPrice: `$${i * 100}`,
      },
      1000 + i
    )
  }
  assert.equal(list.length, MAX_RECENTLY_VIEWED)
  assert.equal(list[0].id, "prod_10")

  // Re-viewing prod_5 moves it to front without duplicating
  list = upsertRecentlyViewed(
    list,
    {
      id: "prod_5",
      handle: "h-5",
      title: "Hardware 5",
      brand: "VOLTRA",
      thumbnail: null,
      sku: "SKU-5",
      formattedPrice: "$500",
    },
    2000
  )
  assert.equal(list.length, MAX_RECENTLY_VIEWED)
  assert.equal(list[0].id, "prod_5")

  console.log("PASS: phase-12-content-ux-email.test.ts (all assertions passed)")
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})

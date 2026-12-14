import assert from "node:assert/strict"
import {
  BLOG_POSTS,
  BUYING_GUIDES,
  FAQ_ITEMS,
  getBlogPostBySlug,
  getBuyingGuideBySlug,
} from "../util/editorial-content"
import {
  buildUnsplashSrcSet,
  getBrandLogoUrl,
  getCategoryPhoto,
  HOME_MEDIA,
  optimizeUnsplashUrl,
} from "../util/home-media"

// Home media photography manifest validation
assert.ok(HOME_MEDIA.heroSpotlight.url.startsWith("https://images.unsplash.com/"))
assert.ok(HOME_MEDIA.promoSsdDeals.url.startsWith("https://images.unsplash.com/"))
assert.equal(getCategoryPhoto("gpus"), HOME_MEDIA.bannerCustomPc)
assert.equal(getCategoryPhoto("unknown-category"), HOME_MEDIA.bannerCoreFest)

const mobileHeroUrl = optimizeUnsplashUrl(
  "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1000&q=80",
  420,
  55
)
assert.ok(mobileHeroUrl.includes("fm=webp"))
assert.ok(mobileHeroUrl.includes("w=420"))
assert.ok(mobileHeroUrl.includes("q=55"))
const heroSrcSet = buildUnsplashSrcSet(HOME_MEDIA.heroSpotlight.url, [
  { width: 420, quality: 55 },
  { width: 640, quality: 72 },
])
assert.ok(heroSrcSet?.includes("420w"))
assert.ok(heroSrcSet?.includes("640w"))
assert.equal(optimizeUnsplashUrl("http://localhost:9000/static/cpu.svg", 420, 55), "http://localhost:9000/static/cpu.svg")
assert.equal(buildUnsplashSrcSet("http://localhost:9000/static/cpu.svg"), undefined)

// Brand Clearbit logo resolution & fallback behavior
assert.equal(getBrandLogoUrl("AMD"), "https://logo.clearbit.com/amd.com")
assert.equal(getBrandLogoUrl("NVIDIA"), "https://logo.clearbit.com/nvidia.com")
assert.equal(getBrandLogoUrl("CoreWave Graphics"), null)
assert.equal(getBrandLogoUrl(""), null)

// Editorial content & routes
assert.ok(BLOG_POSTS.length >= 2)
assert.ok(BUYING_GUIDES.length >= 3)
assert.ok(FAQ_ITEMS.length >= 4)

for (const post of BLOG_POSTS) {
  assert.equal(getBlogPostBySlug(post.slug)?.title, post.title)
}
for (const guide of BUYING_GUIDES) {
  assert.equal(getBuyingGuideBySlug(guide.slug)?.title, guide.title)
}
assert.equal(getBlogPostBySlug("non-existent-slug"), undefined)
assert.equal(getBuyingGuideBySlug("non-existent-guide"), undefined)

console.log("homepage-routes unit checks passed")

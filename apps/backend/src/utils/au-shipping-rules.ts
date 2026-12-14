/**
 * Configurable Australian postcode, regional delivery zone, and Click & Collect
 * eligibility rules for local development shipping options.
 *
 * NOTE: Shipping rates using `manual_manual` are local development placeholders
 * and do not represent live carrier quotes (e.g. Australia Post or StarTrack).
 */

export type AuShippingZone = "metro" | "regional" | "remote" | "unknown";

export type PostcodeRange = readonly [min: number, max: number];

/**
 * Sydney Metro & Greater Sydney pickup catchment postcodes for Click & Collect
 * at the Sydney Development Warehouse.
 */
export const DEFAULT_SYDNEY_PICKUP_POSTCODE_RANGES: readonly PostcodeRange[] = [
  [2000, 2234], // Sydney Metro, Eastern Suburbs, Inner West, North Shore, Sutherland
  [2555, 2574], // Macarthur / Camden / Wollondilly
  [2745, 2770], // Penrith / Western Sydney
];

/**
 * Major Australian metropolitan postcode ranges.
 */
export const AU_METRO_POSTCODE_RANGES: readonly PostcodeRange[] = [
  [800, 832], // Darwin Metro
  [2000, 2234], // Sydney Metro
  [2600, 2618], // Canberra ACT
  [2900, 2920], // Canberra Tuggeranong / Gungahlin
  [3000, 3207], // Melbourne Metro
  [4000, 4179], // Brisbane Metro
  [5000, 5199], // Adelaide Metro
  [6000, 6199], // Perth Metro
  [7000, 7099], // Hobart Metro
];

/**
 * Remote Australian postcode ranges where Express shipping is disabled in local
 * placeholder rules.
 */
export const AU_REMOTE_POSTCODE_RANGES: readonly PostcodeRange[] = [
  [870, 899], // Remote NT / Alice Springs outback
  [2898, 2899], // Lord Howe Island / Norfolk Island
  [4825, 4895], // Remote Outback QLD / Gulf / Cape York
  [6700, 6799], // Remote Kimberley / Pilbara / Christmas & Cocos Islands
  [7255, 7257], // Bass Strait Islands
];

export const SYDNEY_WAREHOUSE_NAME = "Sydney Development Warehouse (Test)";

function parsePostcodeRangesFromEnv(
  raw: string | undefined,
  fallback: readonly PostcodeRange[]
): readonly PostcodeRange[] {
  if (!raw?.trim()) {
    return fallback;
  }

  const parsed: PostcodeRange[] = [];
  for (const token of raw.split(",")) {
    const trimmed = token.trim();
    const match = trimmed.match(/^(\d{4})-(\d{4})$/);
    if (match) {
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start <= end) {
        parsed.push([start, end]);
      }
    }
  }

  return parsed.length > 0 ? parsed : fallback;
}

function inRanges(num: number, ranges: readonly PostcodeRange[]): boolean {
  return ranges.some(([min, max]) => num >= min && num <= max);
}

/**
 * Validates that an Australian postcode is a 4-digit code in valid AU range (0200-9999).
 */
export function isValidAustralianPostcode(
  postcode?: string | null
): boolean {
  if (!postcode) {
    return false;
  }
  const trimmed = postcode.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return false;
  }
  const num = Number(trimmed);
  return num >= 200 && num <= 9999;
}

/**
 * Classifies an Australian postcode into `metro`, `regional`, `remote`, or `unknown`.
 */
export function getAuShippingZone(
  postcode?: string | null,
  countryCode?: string | null
): AuShippingZone {
  if (countryCode && countryCode.toLowerCase() !== "au") {
    return "unknown";
  }

  if (!isValidAustralianPostcode(postcode)) {
    return "unknown";
  }

  const num = Number(postcode!.trim());
  if (inRanges(num, AU_REMOTE_POSTCODE_RANGES)) {
    return "remote";
  }
  if (inRanges(num, AU_METRO_POSTCODE_RANGES)) {
    return "metro";
  }
  return "regional";
}

/**
 * Checks whether the given postcode is eligible for Sydney Warehouse Click & Collect.
 */
export function isClickAndCollectPostcodeEligible(
  postcode?: string | null,
  countryCode?: string | null
): boolean {
  if (countryCode && countryCode.toLowerCase() !== "au") {
    return false;
  }
  if (!isValidAustralianPostcode(postcode)) {
    return false;
  }

  const ranges = parsePostcodeRangesFromEnv(
    process.env.COREWAVE_PICKUP_POSTCODES,
    DEFAULT_SYDNEY_PICKUP_POSTCODE_RANGES
  );

  return inRanges(Number(postcode!.trim()), ranges);
}

/**
 * Checks whether all items in the cart have sufficient available inventory at the
 * specified stock location (or allow backorders / do not manage inventory).
 */
export function hasPickupInventoryAtLocation(
  items: any[] | undefined,
  pickupLocationId?: string
): boolean {
  if (!items?.length) {
    return true;
  }

  return items.every((item) => {
    const variant = item?.variant;
    if (!variant || !variant.manage_inventory || variant.allow_backorder) {
      return true;
    }

    const inventoryItems = variant.inventory_items ?? [];
    if (!inventoryItems.length) {
      return false;
    }

    const quantityNeeded = Number(item.quantity ?? 1);

    return inventoryItems.every((invLink: any) => {
      const levels = invLink?.inventory?.location_levels ?? [];
      if (!pickupLocationId) {
        return levels.some(
          (lvl: any) =>
            Number(lvl.stocked_quantity ?? 0) - Number(lvl.reserved_quantity ?? 0) >=
            quantityNeeded * Number(invLink.required_quantity ?? 1)
        );
      }

      const level = levels.find((lvl: any) => lvl.location_id === pickupLocationId);
      if (!level) {
        return false;
      }

      const available =
        Number(level.stocked_quantity ?? 0) - Number(level.reserved_quantity ?? 0);
      return available >= quantityNeeded * Number(invLink.required_quantity ?? 1);
    });
  });
}

export function evaluateAuCartShippingContext(
  cart: {
    shipping_address?: {
      country_code?: string | null;
      postal_code?: string | null;
    } | null;
    items?: any[];
  } | null,
  pickupLocationId?: string
): {
  au_shipping_zone: AuShippingZone;
  click_and_collect_eligible: "true" | "false";
  express_eligible: "true" | "false";
} {
  const countryCode = cart?.shipping_address?.country_code;
  const postalCode = cart?.shipping_address?.postal_code;

  if (!countryCode || countryCode.toLowerCase() !== "au") {
    return {
      au_shipping_zone: "unknown",
      click_and_collect_eligible: "false",
      express_eligible: "true",
    };
  }

  const zone = getAuShippingZone(postalCode, countryCode);
  const pickupPostcodeOk = isClickAndCollectPostcodeEligible(
    postalCode,
    countryCode
  );
  const pickupStockOk = hasPickupInventoryAtLocation(
    cart?.items,
    pickupLocationId
  );

  return {
    au_shipping_zone: zone === "unknown" ? "metro" : zone,
    click_and_collect_eligible: pickupPostcodeOk && pickupStockOk ? "true" : "false",
    express_eligible: zone === "remote" ? "false" : "true",
  };
}

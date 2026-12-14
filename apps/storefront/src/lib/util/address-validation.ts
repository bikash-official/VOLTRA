export function validateAustralianPostcode(
  postalCode: string,
  countryCode?: string | null
): string | null {
  const trimmed = postalCode.trim()
  if (!trimmed) {
    return "Postcode is required."
  }

  const normalizedCountry = (countryCode || "").trim().toLowerCase()
  if (normalizedCountry === "au" || normalizedCountry === "") {
    if (!/^\d{4}$/.test(trimmed)) {
      return "Enter a valid 4-digit Australian postcode (e.g. 2000)."
    }
    const numeric = Number.parseInt(trimmed, 10)
    if (numeric < 200 || numeric > 9999) {
      return "Australian postcodes must be between 0200 and 9999."
    }
  }

  return null
}

export function validateAddressFields(
  values: Record<string, string>,
  prefix: "shipping_address" | "billing_address",
  options?: { requireEmail?: boolean }
): Record<string, string> {
  const errors: Record<string, string> = {}

  const requiredFields: Array<{ key: string; label: string }> = [
    { key: `${prefix}.first_name`, label: "First name" },
    { key: `${prefix}.last_name`, label: "Last name" },
    { key: `${prefix}.phone`, label: "Phone number" },
    { key: `${prefix}.address_1`, label: "Street address" },
    { key: `${prefix}.city`, label: "Suburb / City" },
    { key: `${prefix}.country_code`, label: "Country" },
  ]

  for (const field of requiredFields) {
    if (!(values[field.key] || "").trim()) {
      errors[field.key] = `${field.label} is required.`
    }
  }

  const postcodeError = validateAustralianPostcode(
    values[`${prefix}.postal_code`] || "",
    values[`${prefix}.country_code`]
  )
  if (postcodeError) {
    errors[`${prefix}.postal_code`] = postcodeError
  }

  if (options?.requireEmail) {
    const email = (values.email || "").trim()
    if (!email) {
      errors.email = "Email address is required."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address."
    }
  }

  return errors
}

export function extractAddressValuesFromFormData(
  formData: FormData,
  prefix: "shipping_address" | "billing_address"
): Record<string, string> {
  const keys = [
    `${prefix}.first_name`,
    `${prefix}.last_name`,
    `${prefix}.address_1`,
    `${prefix}.company`,
    `${prefix}.postal_code`,
    `${prefix}.city`,
    `${prefix}.country_code`,
    `${prefix}.province`,
    `${prefix}.phone`,
    "email",
  ]
  const out: Record<string, string> = {}
  for (const key of keys) {
    const raw = formData.get(key)
    out[key] = typeof raw === "string" ? raw : ""
  }
  return out
}

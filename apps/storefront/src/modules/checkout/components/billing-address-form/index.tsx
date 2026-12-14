import CountrySelect from "@/modules/checkout/components/country-select"
import Input from "@/modules/common/components/input"
import { B2BCart } from "@/types"
import React, { useMemo, useState } from "react"

const BillingAddressForm = ({
  cart,
  fieldErrors = {},
  onClearFieldError,
}: {
  cart: B2BCart | null
  fieldErrors?: Record<string, string>
  onClearFieldError?: (field: string) => void
}) => {
  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  const defaultCountry =
    cart?.billing_address?.country_code ||
    cart?.shipping_address?.country_code ||
    countriesInRegion?.[0] ||
    "au"

  const [formData, setFormData] = useState<Record<string, string>>(() => ({
    "billing_address.first_name": cart?.billing_address?.first_name || "",
    "billing_address.last_name": cart?.billing_address?.last_name || "",
    "billing_address.address_1": cart?.billing_address?.address_1 || "",
    "billing_address.company":
      cart?.billing_address?.company || cart?.company?.name || "",
    "billing_address.postal_code": cart?.billing_address?.postal_code || "",
    "billing_address.city": cart?.billing_address?.city || "",
    "billing_address.country_code": defaultCountry,
    "billing_address.province": cart?.billing_address?.province || "",
    "billing_address.phone": cart?.billing_address?.phone || "",
  }))

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    onClearFieldError?.(name)
  }

  return (
    <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
      <Input
        label="First name"
        name="billing_address.first_name"
        autoComplete="given-name"
        value={formData["billing_address.first_name"]}
        onChange={handleChange}
        error={fieldErrors["billing_address.first_name"]}
        required
        data-testid="billing-first-name-input"
      />
      <Input
        label="Last name"
        name="billing_address.last_name"
        autoComplete="family-name"
        value={formData["billing_address.last_name"]}
        onChange={handleChange}
        error={fieldErrors["billing_address.last_name"]}
        required
        data-testid="billing-last-name-input"
      />
      <Input
        label="Phone"
        name="billing_address.phone"
        autoComplete="tel"
        value={formData["billing_address.phone"]}
        onChange={handleChange}
        error={fieldErrors["billing_address.phone"]}
        required
        data-testid="billing-phone-input"
      />
      <Input
        label="Company name (optional)"
        name="billing_address.company"
        value={formData["billing_address.company"]}
        onChange={handleChange}
        autoComplete="organization"
        data-testid="billing-company-input"
      />
      <div className="small:col-span-2">
        <Input
          label="Street address"
          name="billing_address.address_1"
          autoComplete="address-line1"
          value={formData["billing_address.address_1"]}
          onChange={handleChange}
          error={fieldErrors["billing_address.address_1"]}
          required
          data-testid="billing-address-input"
        />
      </div>
      <div className="grid small:grid-cols-3 grid-cols-2 gap-4 small:col-span-2">
        <Input
          label="Suburb / City"
          name="billing_address.city"
          autoComplete="address-level2"
          value={formData["billing_address.city"]}
          onChange={handleChange}
          error={fieldErrors["billing_address.city"]}
          required
          data-testid="billing-city-input"
        />
        <Input
          label="State / Territory (e.g. NSW)"
          name="billing_address.province"
          autoComplete="address-level1"
          value={formData["billing_address.province"]}
          onChange={handleChange}
          error={fieldErrors["billing_address.province"]}
          data-testid="billing-province-input"
        />
        <div className="col-span-2 small:col-span-1">
          <Input
            label="Postcode (4 digits)"
            name="billing_address.postal_code"
            autoComplete="postal-code"
            inputMode="numeric"
            value={formData["billing_address.postal_code"]}
            onChange={handleChange}
            error={fieldErrors["billing_address.postal_code"]}
            required
            data-testid="billing-postal-code-input"
          />
        </div>
        <div className="col-span-2 small:col-span-3 flex flex-col">
          <CountrySelect
            name="billing_address.country_code"
            autoComplete="country"
            region={cart?.region}
            value={formData["billing_address.country_code"]}
            onChange={handleChange}
            required
            data-testid="billing-country-select"
          />
          {fieldErrors["billing_address.country_code"] && (
            <p
              role="alert"
              className="text-xs font-medium text-status-oos mt-1 pl-1"
            >
              {fieldErrors["billing_address.country_code"]}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default BillingAddressForm

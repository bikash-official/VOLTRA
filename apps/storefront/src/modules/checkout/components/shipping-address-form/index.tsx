import AddressSelect from "@/modules/checkout/components/address-select"
import CountrySelect from "@/modules/checkout/components/country-select"
import Input from "@/modules/common/components/input"
import { B2BCart, B2BCustomer } from "@/types"
import { HttpTypes } from "@medusajs/types"
import { mapKeys } from "lodash"
import React, { useMemo, useState } from "react"

const ShippingAddressForm = ({
  customer,
  cart,
  fieldErrors = {},
  onClearFieldError,
}: {
  customer: B2BCustomer | null
  cart: B2BCart | null
  fieldErrors?: Record<string, string>
  onClearFieldError?: (field: string) => void
}) => {
  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  const defaultCountry =
    cart?.shipping_address?.country_code || countriesInRegion?.[0] || "au"

  const [formData, setFormData] = useState<Record<string, string>>(() => ({
    "shipping_address.first_name": cart?.shipping_address?.first_name || "",
    "shipping_address.last_name": cart?.shipping_address?.last_name || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.company":
      cart?.shipping_address?.company || cart?.company?.name || "",
    "shipping_address.postal_code": cart?.shipping_address?.postal_code || "",
    "shipping_address.city": cart?.shipping_address?.city || "",
    "shipping_address.country_code": defaultCountry,
    "shipping_address.province": cart?.shipping_address?.province || "",
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    email: customer?.email || cart?.email || "",
  }))

  const addressesInRegion = useMemo(
    () =>
      customer?.addresses.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  const setFormAddress = (
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    if (address) {
      setFormData((prevState) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name?.toString() || "",
        "shipping_address.last_name": address?.last_name?.toString() || "",
        "shipping_address.address_1": address?.address_1?.toString() || "",
        "shipping_address.company": address?.company?.toString() || "",
        "shipping_address.postal_code": address?.postal_code?.toString() || "",
        "shipping_address.city": address?.city?.toString() || "",
        "shipping_address.country_code":
          address?.country_code?.toString() || defaultCountry,
        "shipping_address.province": address?.province?.toString() || "",
        "shipping_address.phone": address?.phone?.toString() || "",
      }))
    }

    if (email) {
      setFormData((prevState) => ({
        ...prevState,
        email: email.toString() || "",
      }))
    }
  }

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
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <div className="mb-5 flex flex-col gap-y-3 rounded-control border border-border-subtle bg-surface-subtle p-4">
          <p className="text-xs font-medium text-text-secondary">
            {`Hi ${customer.first_name}, do you want to use one of your saved addresses?`}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={
              mapKeys(formData, (_, key) =>
                key.replace("shipping_address.", "")
              ) as unknown as HttpTypes.StoreCartAddress
            }
            onSelect={setFormAddress}
          />
        </div>
      )}
      <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
        <Input
          label="First name"
          name="shipping_address.first_name"
          autoComplete="given-name"
          value={formData["shipping_address.first_name"]}
          onChange={handleChange}
          error={fieldErrors["shipping_address.first_name"]}
          required
          data-testid="shipping-first-name-input"
        />
        <Input
          label="Last name"
          name="shipping_address.last_name"
          autoComplete="family-name"
          value={formData["shipping_address.last_name"]}
          onChange={handleChange}
          error={fieldErrors["shipping_address.last_name"]}
          required
          data-testid="shipping-last-name-input"
        />
        {!customer && (
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            error={fieldErrors.email}
            required
            data-testid="shipping-email-input"
          />
        )}
        <Input
          label="Phone"
          name="shipping_address.phone"
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          error={fieldErrors["shipping_address.phone"]}
          required
          data-testid="shipping-phone-input"
        />
        <div className={customer ? "small:col-span-2" : ""}>
          <Input
            label="Company name (optional)"
            name="shipping_address.company"
            value={formData["shipping_address.company"]}
            onChange={handleChange}
            autoComplete="organization"
            data-testid="shipping-company-input"
          />
        </div>
        <div className="small:col-span-2">
          <Input
            label="Street address"
            name="shipping_address.address_1"
            autoComplete="address-line1"
            value={formData["shipping_address.address_1"]}
            onChange={handleChange}
            error={fieldErrors["shipping_address.address_1"]}
            required
            data-testid="shipping-address-input"
          />
        </div>
        <div className="grid small:grid-cols-3 grid-cols-2 gap-4 small:col-span-2">
          <Input
            label="Suburb / City"
            name="shipping_address.city"
            autoComplete="address-level2"
            value={formData["shipping_address.city"]}
            onChange={handleChange}
            error={fieldErrors["shipping_address.city"]}
            required
            data-testid="shipping-city-input"
          />
          <Input
            label="State / Territory (e.g. NSW)"
            name="shipping_address.province"
            autoComplete="address-level1"
            value={formData["shipping_address.province"]}
            onChange={handleChange}
            error={fieldErrors["shipping_address.province"]}
            data-testid="shipping-province-input"
          />
          <div className="col-span-2 small:col-span-1">
            <Input
              label="Postcode (4 digits)"
              name="shipping_address.postal_code"
              autoComplete="postal-code"
              inputMode="numeric"
              value={formData["shipping_address.postal_code"]}
              onChange={handleChange}
              error={fieldErrors["shipping_address.postal_code"]}
              required
              data-testid="shipping-postal-code-input"
            />
          </div>
          <div className="col-span-2 small:col-span-3 flex flex-col">
            <CountrySelect
              name="shipping_address.country_code"
              autoComplete="country"
              region={cart?.region}
              value={formData["shipping_address.country_code"]}
              onChange={handleChange}
              required
              data-testid="shipping-country-select"
            />
            {fieldErrors["shipping_address.country_code"] && (
              <p
                role="alert"
                className="text-xs font-medium text-status-oos mt-1 pl-1"
              >
                {fieldErrors["shipping_address.country_code"]}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default ShippingAddressForm

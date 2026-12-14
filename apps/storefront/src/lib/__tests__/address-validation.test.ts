import assert from "node:assert/strict"
import test from "node:test"
import {
  validateAddressFields,
  validateAustralianPostcode,
} from "../util/address-validation"

test("validateAustralianPostcode accepts valid 4-digit AU postcodes", () => {
  assert.equal(validateAustralianPostcode("2000", "au"), null)
  assert.equal(validateAustralianPostcode("0800", "AU"), null)
  assert.equal(validateAustralianPostcode("9999", "au"), null)
  assert.equal(validateAustralianPostcode("0200", "au"), null)
})

test("validateAustralianPostcode rejects invalid AU postcodes", () => {
  assert.ok(validateAustralianPostcode("", "au"))
  assert.ok(validateAustralianPostcode("200", "au"))
  assert.ok(validateAustralianPostcode("20000", "au"))
  assert.ok(validateAustralianPostcode("0199", "au"))
  assert.ok(validateAustralianPostcode("NSW2", "au"))
})

test("validateAddressFields validates required shipping fields and email", () => {
  const errors = validateAddressFields(
    {
      "shipping_address.first_name": "Alex",
      "shipping_address.last_name": "Smith",
      "shipping_address.phone": "0412345678",
      "shipping_address.address_1": "10 George St",
      "shipping_address.city": "Sydney",
      "shipping_address.country_code": "au",
      "shipping_address.postal_code": "123",
      email: "invalid-email",
    },
    "shipping_address",
    { requireEmail: true }
  )

  assert.ok(errors["shipping_address.postal_code"])
  assert.ok(errors.email)
  assert.equal(errors["shipping_address.first_name"], undefined)
})

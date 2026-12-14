const CURRENCY_LOCALE_MAP: Record<string, string> = {
  aud: "en-AU",
  usd: "en-US",
  eur: "en-IE",
  gbp: "en-GB",
  nzd: "en-NZ",
  inr: "en-IN",
  sgd: "en-SG",
  cad: "en-CA",
}

export const getLocaleForCurrency = (currencyCode?: string): string => {
  const code = currencyCode?.toLowerCase().trim()
  if (code && CURRENCY_LOCALE_MAP[code]) {
    return CURRENCY_LOCALE_MAP[code]
  }
  return "en-AU"
}

export const getTaxDisplayLabel = ({
  isTaxInclusive,
  currencyCode,
  countryCode,
}: {
  isTaxInclusive?: boolean | null
  currencyCode?: string | null
  countryCode?: string | null
}): string => {
  const isAustralia =
    currencyCode?.toLowerCase() === "aud" ||
    countryCode?.toLowerCase() === "au"

  if (isAustralia) {
    return isTaxInclusive === false ? "Excl. GST" : "Incl. GST"
  }

  return isTaxInclusive ? "Incl. tax" : "Excl. tax"
}

type ConvertToLocaleParams = {
  amount: number
  currency_code: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  locale?: string
}

export const convertToLocale = ({
  amount,
  currency_code,
  minimumFractionDigits,
  maximumFractionDigits,
  locale,
}: ConvertToLocaleParams) => {
  const resolvedLocale = locale ?? getLocaleForCurrency(currency_code)

  return currency_code && currency_code.trim().length > 0
    ? new Intl.NumberFormat(resolvedLocale, {
        style: "currency",
        currency: currency_code.toUpperCase(),
        minimumFractionDigits,
        maximumFractionDigits,
      }).format(amount)
    : amount.toString()
}

"use client"

import CoreWaveStatusState from "@/modules/common/components/status-state"
import { useEffect } from "react"

export default function RootAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[CoreWave Storefront] Root error:", error)
  }, [error])

  return (
    <CoreWaveStatusState
      codeLabel="System Recovery"
      title="Something went wrong"
      description="An unexpected error interrupted your CoreWave Commerce session. Try reloading this page or return to the storefront."
      digest={error.digest}
      onRetry={reset}
      primaryHref="/au"
      primaryLabel="Back to store"
    />
  )
}

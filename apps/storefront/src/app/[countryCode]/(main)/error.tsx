"use client"

import CoreWaveStatusState from "@/modules/common/components/status-state"
import { useEffect } from "react"

export default function MainRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[CoreWave Storefront] Route error:", error)
  }, [error])

  return (
    <CoreWaveStatusState
      codeLabel="Route Recovery"
      title="Something went wrong"
      description="We hit an unexpected issue loading this CoreWave page. You can retry loading the view or return to the main store."
      digest={error.digest}
      onRetry={reset}
      primaryLabel="Back to store"
    />
  )
}

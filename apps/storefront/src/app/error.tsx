"use client"

import VOLTRAStatusState from "@/modules/common/components/status-state"
import { useEffect } from "react"

export default function RootAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[VOLTRA Storefront] Root error:", error)
  }, [error])

  return (
    <VOLTRAStatusState
      codeLabel="System Recovery"
      title="Something went wrong"
      description="An unexpected error interrupted your VOLTRA session. Try reloading this page or return to the storefront."
      digest={error.digest}
      onRetry={reset}
      primaryHref="/au"
      primaryLabel="Back to store"
    />
  )
}

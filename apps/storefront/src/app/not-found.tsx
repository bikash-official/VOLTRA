import CoreWaveStatusState from "@/modules/common/components/status-state"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "404 | Page Not Found",
  description: "The requested CoreWave Commerce page could not be found.",
}

export default function RootNotFound() {
  return (
    <CoreWaveStatusState
      codeLabel="404 · Not Found"
      title="Page not found"
      description="The CoreWave Commerce page you tried to access does not exist or may have moved."
      primaryHref="/au"
      primaryLabel="Back to store"
    />
  )
}

import VOLTRAStatusState from "@/modules/common/components/status-state"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "404 | Page Not Found",
  description: "The requested VOLTRA page could not be found.",
}

export default function NotFound() {
  return (
    <VOLTRAStatusState
      codeLabel="404 · Not Found"
      title="Page not found"
      description="The hardware page or route you tried to access does not exist or may have moved."
      primaryLabel="Back to store"
    />
  )
}

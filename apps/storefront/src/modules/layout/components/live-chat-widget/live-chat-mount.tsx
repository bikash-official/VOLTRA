"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

const LiveChatWidget = dynamic(() => import("./index"), { ssr: false })

export default function LiveChatMount() {
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    if (shouldLoad) return

    const triggerLoad = () => setShouldLoad(true)

    window.addEventListener("scroll", triggerLoad, { once: true, passive: true })
    window.addEventListener("pointerdown", triggerLoad, { once: true, passive: true })
    window.addEventListener("keydown", triggerLoad, { once: true })

    let idleHandle: number | undefined
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(triggerLoad, { timeout: 2800 })
    } else {
      timeoutHandle = setTimeout(triggerLoad, 2200)
    }

    return () => {
      window.removeEventListener("scroll", triggerLoad)
      window.removeEventListener("pointerdown", triggerLoad)
      window.removeEventListener("keydown", triggerLoad)
      if (
        idleHandle !== undefined &&
        typeof window.cancelIdleCallback === "function"
      ) {
        window.cancelIdleCallback(idleHandle)
      }
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle)
      }
    }
  }, [shouldLoad])

  if (!shouldLoad) {
    return null
  }

  return <LiveChatWidget />
}

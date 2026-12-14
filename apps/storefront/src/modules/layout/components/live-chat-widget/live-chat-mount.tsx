"use client"

import dynamic from "next/dynamic"

const LiveChatWidget = dynamic(() => import("./index"), { ssr: false })

export default function LiveChatMount() {
  return <LiveChatWidget />
}

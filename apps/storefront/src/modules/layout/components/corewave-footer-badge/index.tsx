import LogoIcon from "@/modules/common/icons/logo"
import { Text } from "@medusajs/ui"

export const CoreWaveFooterBadge = () => {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-control border border-border-subtle bg-surface-subtle px-3 py-1.5">
      <LogoIcon className="w-5 h-5" />
      <Text className="txt-compact-small text-neutral-700">
        CoreWave Commerce AU ·{" "}
        <span className="font-mono text-[11px] text-corewave-cyan-hover font-semibold">
          Sydney Dispatch
        </span>
      </Text>
    </div>
  )
}

export default CoreWaveFooterBadge

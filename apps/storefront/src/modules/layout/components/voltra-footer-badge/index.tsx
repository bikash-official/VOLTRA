import LogoIcon from "@/modules/common/icons/logo"
import { Text } from "@medusajs/ui"

export const VoltraFooterBadge = () => {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-control border border-voltra-cyan/30 bg-voltra-elevated px-3 py-1.5">
      <LogoIcon className="w-5 h-5" />
      <Text className="txt-compact-small text-slate-200">
        VOLTRA AU ·{" "}
        <span className="font-mono text-[11px] text-voltra-cyan font-semibold">
          Sydney Dispatch
        </span>
      </Text>
    </div>
  )
}

export default VoltraFooterBadge

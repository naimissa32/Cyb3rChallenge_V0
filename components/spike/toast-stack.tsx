"use client"

import { cn } from "@/lib/utils"
import { useSpikeStore } from "@/lib/spike/spike-store"
import type { DirectorToast, DirectorToastTone } from "@/types/spike"

const TONE_CLASS: Record<DirectorToastTone, string> = {
  success: "border-green-500/40 bg-green-500/[0.06] text-green-200",
  info: "border-cyan-500/40 bg-cyan-500/[0.06] text-cyan-200",
  warning: "border-amber-500/40 bg-amber-500/[0.06] text-amber-200",
  danger: "border-red-500/45 bg-red-500/[0.07] text-red-200",
}

const TONE_GLOW: Record<DirectorToastTone, string> = {
  success: "shadow-[0_0_20px_rgba(34,197,94,0.18)]",
  info: "shadow-[0_0_20px_rgba(34,211,238,0.18)]",
  warning: "shadow-[0_0_20px_rgba(245,158,11,0.18)]",
  danger: "shadow-[0_0_20px_rgba(239,68,68,0.22)]",
}

export function ToastStack(): React.ReactElement {
  const toasts = useSpikeStore((s) => s.toasts)
  const dismiss = useSpikeStore((s) => s.dismissToast)

  if (toasts.length === 0) return <></>

  return (
    <div className="pointer-events-none fixed top-3 right-3 z-50 flex flex-col gap-2 w-[320px]">
      {toasts.map((t) => (
        <ToastTile key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  )
}

function ToastTile({ toast, onDismiss }: { toast: DirectorToast; onDismiss: () => void }): React.ReactElement {
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-auto rounded-md border backdrop-blur-sm px-3 py-2 font-mono text-[11.5px] animate-toast-in",
        TONE_CLASS[toast.tone],
        TONE_GLOW[toast.tone],
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-semibold leading-tight">{toast.title}</div>
          {toast.detail && (
            <div className="text-white/55 text-[10.5px] leading-snug mt-0.5">{toast.detail}</div>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-white/30 hover:text-white/70 transition-colors leading-none"
          aria-label="Cerrar"
        >
          ×
        </button>
      </div>
      <style>{`
        @keyframes toastIn {
          0% { opacity: 0; transform: translateY(-6px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-toast-in { animation: toastIn 220ms cubic-bezier(0.19, 1, 0.22, 1) both; }
      `}</style>
    </div>
  )
}

"use client"

import { useState } from "react"
import { Copy, Check } from "lucide-react"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { TeamInvitation } from "@/types/team"

interface Props {
  teamId: string
  isOpen: boolean
  onClose: () => void
}

type ActiveTab = "email" | "link"

interface InviteEmailResponse {
  success: boolean
  error?: { message: string }
}

interface InviteLinkResponse {
  success: boolean
  data?: TeamInvitation
  error?: { message: string }
}

export function InviteDialog({ teamId, isOpen, onClose }: Props): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ActiveTab>("email")
  const [email, setEmail] = useState("")
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [isGeneratingLink, setIsGeneratingLink] = useState(false)
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [hasCopied, setHasCopied] = useState(false)

  function handleClose(): void {
    setEmail("")
    setGeneratedLink(null)
    setHasCopied(false)
    setActiveTab("email")
    onClose()
  }

  async function handleSendEmail(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()

    if (!email.trim()) {
      toast.error("Ingresa un email valido")
      return
    }

    setIsSendingEmail(true)
    try {
      const res = await fetch(`/api/team/${teamId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      })
      const json = (await res.json()) as InviteEmailResponse

      if (!json.success) {
        toast.error(json.error?.message ?? "Error al enviar la invitacion")
        return
      }

      toast.success(`Invitacion enviada a ${email}`)
      setEmail("")
    } catch {
      toast.error("Error de red. Intenta de nuevo.")
    } finally {
      setIsSendingEmail(false)
    }
  }

  async function handleGenerateLink(): Promise<void> {
    setIsGeneratingLink(true)
    try {
      const res = await fetch(`/api/team/${teamId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
      const json = (await res.json()) as InviteLinkResponse

      if (!json.success || !json.data) {
        toast.error(json.error?.message ?? "Error al generar el link")
        return
      }

      const link = `${window.location.origin}/team/join/${json.data.token}`
      setGeneratedLink(link)
    } catch {
      toast.error("Error de red. Intenta de nuevo.")
    } finally {
      setIsGeneratingLink(false)
    }
  }

  async function handleCopy(): Promise<void> {
    if (!generatedLink) return
    try {
      await navigator.clipboard.writeText(generatedLink)
      setHasCopied(true)
      toast.success("Link copiado al portapapeles")
      setTimeout(() => setHasCopied(false), 2000)
    } catch {
      toast.error("No se pudo copiar. Copia el link manualmente.")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-[#0d0d0f] border-white/5 max-w-md">
        <DialogHeader>
          <DialogTitle className="font-mono text-base text-zinc-100">
            Invitar miembro
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-6 pt-2">
          <div className="flex gap-1 rounded-md border border-white/5 bg-[#060608] p-1">
            {(["email", "link"] as ActiveTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex-1 py-1.5 rounded font-mono text-xs transition-colors duration-200",
                  activeTab === tab
                    ? "bg-green-500/10 text-green-500 border border-green-500/20"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {tab === "email" ? "Por email" : "Por link"}
              </button>
            ))}
          </div>

          {activeTab === "email" && (
            <form onSubmit={handleSendEmail} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="invite-email"
                  className="font-mono text-xs text-zinc-400 uppercase tracking-wider"
                >
                  Email
                </Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analista@empresa.com"
                  disabled={isSendingEmail}
                  className={cn(
                    "bg-[#060608] border-white/10 font-mono text-sm text-zinc-100 placeholder:text-zinc-700",
                    "focus-visible:ring-green-500/30 focus-visible:border-green-500/40"
                  )}
                />
              </div>
              <Button
                type="submit"
                disabled={isSendingEmail || !email.trim()}
                className="bg-green-500 hover:bg-green-400 text-black font-mono font-semibold text-sm transition-colors duration-200 disabled:opacity-40"
              >
                {isSendingEmail ? "Enviando..." : "Enviar invitacion"}
              </Button>
            </form>
          )}

          {activeTab === "link" && (
            <div className="flex flex-col gap-4">
              {!generatedLink ? (
                <Button
                  onClick={handleGenerateLink}
                  disabled={isGeneratingLink}
                  className="bg-green-500 hover:bg-green-400 text-black font-mono font-semibold text-sm transition-colors duration-200 disabled:opacity-40"
                >
                  {isGeneratingLink ? "Generando..." : "Generar link"}
                </Button>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <Label className="font-mono text-xs text-zinc-400 uppercase tracking-wider">
                      Link de invitacion
                    </Label>
                    <p className="font-sans text-xs text-zinc-600">
                      Comparte este link. Expira en 7 dias.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={generatedLink}
                      className="bg-[#060608] border-white/10 font-mono text-xs text-zinc-400 flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleCopy}
                      className="border-white/10 bg-[#060608] hover:bg-white/5 text-zinc-400 hover:text-zinc-100 shrink-0 transition-colors duration-200"
                    >
                      {hasCopied ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleGenerateLink}
                    disabled={isGeneratingLink}
                    className="font-mono text-xs text-zinc-500 hover:text-zinc-300 transition-colors duration-200 disabled:opacity-40"
                  >
                    Generar nuevo link
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

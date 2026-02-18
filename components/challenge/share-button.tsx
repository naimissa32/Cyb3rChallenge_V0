"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Share2, Check, Copy } from "lucide-react"
import { toast } from "sonner"

interface ShareButtonProps {
  challengeId: string
  challengeTitle?: string
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
  showLabel?: boolean
  shareUrl?: string // Optional custom URL, defaults to /challenges/[id]/play
}

/**
 * ShareButton Component
 * 
 * Reusable component for sharing challenges with copy-to-clipboard functionality.
 * Generates a shareable link to the public play page for the challenge.
 */
export function ShareButton({
  challengeId,
  challengeTitle,
  variant = "outline",
  size = "default",
  className = "",
  showLabel = true,
  shareUrl,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  const getShareUrl = () => {
    if (shareUrl) return shareUrl
    
    // Generate public play URL
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    return `${baseUrl}/challenges/${challengeId}/play`
  }

  const handleShare = async () => {
    const url = getShareUrl()

    try {
      // Try modern Clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        toast.success("Link copied to clipboard!", {
          description: challengeTitle 
            ? `Share "${challengeTitle}" with others`
            : "Share this challenge with others",
        })
        
        // Reset copied state after 2 seconds
        setTimeout(() => setCopied(false), 2000)
      } else {
        // Fallback for older browsers or non-secure contexts
        throw new Error("Clipboard API not available")
      }
    } catch (error) {
      // Fallback: Create temporary input element
      try {
        const input = document.createElement("input")
        input.value = url
        input.style.position = "fixed"
        input.style.opacity = "0"
        input.style.pointerEvents = "none"
        document.body.appendChild(input)
        input.select()
        input.setSelectionRange(0, 99999) // For mobile devices
        
        const successful = document.execCommand("copy")
        document.body.removeChild(input)
        
        if (successful) {
          setCopied(true)
          toast.success("Link copied to clipboard!", {
            description: challengeTitle 
              ? `Share "${challengeTitle}" with others`
              : "Share this challenge with others",
          })
          setTimeout(() => setCopied(false), 2000)
        } else {
          throw new Error("Fallback copy failed")
        }
      } catch (fallbackError) {
        // Last resort: Show URL in a toast
        toast.error("Failed to copy link", {
          description: `Please copy this URL manually: ${url}`,
          duration: 10000, // Show longer so user can copy
        })
      }
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleShare}
      disabled={copied}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 mr-2" />
          {showLabel && "Copied!"}
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4 mr-2" />
          {showLabel && "Share"}
        </>
      )}
    </Button>
  )
}

/**
 * ShareLink Component
 * 
 * Simple link-style share button for use in dropdowns or menus
 */
export function ShareLink({
  challengeId,
  challengeTitle,
  className = "",
  onShareComplete,
}: Omit<ShareButtonProps, "variant" | "size" | "showLabel"> & {
  onShareComplete?: () => void
}) {
  const [copied, setCopied] = useState(false)

  const getShareUrl = () => {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    return `${baseUrl}/challenges/${challengeId}/play`
  }

  const handleShare = async () => {
    const url = getShareUrl()

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        toast.success("Link copied to clipboard!")
        onShareComplete?.()
        setTimeout(() => setCopied(false), 2000)
      } else {
        throw new Error("Clipboard API not available")
      }
    } catch (error) {
      try {
        const input = document.createElement("input")
        input.value = url
        input.style.position = "fixed"
        input.style.opacity = "0"
        document.body.appendChild(input)
        input.select()
        const successful = document.execCommand("copy")
        document.body.removeChild(input)
        
        if (successful) {
          setCopied(true)
          toast.success("Link copied to clipboard!")
          onShareComplete?.()
          setTimeout(() => setCopied(false), 2000)
        } else {
          throw new Error("Fallback copy failed")
        }
      } catch (fallbackError) {
        toast.error("Failed to copy link", {
          description: `Please copy this URL manually: ${url}`,
          duration: 10000,
        })
      }
    }
  }

  return (
    <button
      onClick={handleShare}
      className={`flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent transition-colors ${className}`}
      disabled={copied}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="w-4 h-4" />
          Copy Link
        </>
      )}
    </button>
  )
}

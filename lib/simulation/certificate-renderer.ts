/**
 * Certificate Renderer
 *
 * Generates a shareable PNG image of the performance certificate using Canvas API.
 * No external dependencies — pure browser Canvas 2D.
 * Designed for social sharing (1200×630 OG image ratio).
 */

export interface CertificateData {
  playerName: string
  scenarioTitle: string
  category: string
  level: "EXPERT" | "PROFICIENT" | "DEVELOPING"
  score: number
  maxScore: number
  timeSec: number
  dominantSkill: string
  date: string
}

const CANVAS_WIDTH = 1200
const CANVAS_HEIGHT = 630

const LEVEL_COLORS: Record<string, string> = {
  EXPERT: "#22c55e",
  PROFICIENT: "#f59e0b",
  DEVELOPING: "#71717a",
}

/**
 * Render a certificate to a Blob (PNG).
 * Must be called in the browser (uses OffscreenCanvas or regular Canvas).
 */
export async function renderCertificateToBlob(data: CertificateData): Promise<Blob> {
  const canvas = document.createElement("canvas")
  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D context not available")

  // ── Background ──
  ctx.fillStyle = "#060608"
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Subtle gradient overlay
  const grad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  grad.addColorStop(0, "rgba(34, 197, 94, 0.03)")
  grad.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Border
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)"
  ctx.lineWidth = 1
  ctx.strokeRect(24, 24, CANVAS_WIDTH - 48, CANVAS_HEIGHT - 48)

  // Green accent line at top
  ctx.fillStyle = LEVEL_COLORS[data.level] ?? "#22c55e"
  ctx.fillRect(24, 24, CANVAS_WIDTH - 48, 3)

  // ── Brand ──
  ctx.font = "bold 14px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.3)"
  ctx.textAlign = "left"
  ctx.fillText("CYB3RCHALLENGE", 60, 70)

  // ── "CERTIFICADO" label ──
  ctx.font = "10px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)"
  ctx.letterSpacing = "4px"
  ctx.textAlign = "center"
  ctx.fillText("C E R T I F I C A D O", CANVAS_WIDTH / 2, 130)

  // ── Level badge ──
  const levelColor = LEVEL_COLORS[data.level] ?? "#22c55e"
  ctx.font = "bold 48px monospace"
  ctx.fillStyle = levelColor
  ctx.textAlign = "center"
  ctx.fillText(data.level, CANVAS_WIDTH / 2, 200)

  // ── Scenario title ──
  ctx.font = "bold 28px monospace"
  ctx.fillStyle = "#e4e4e7"
  ctx.textAlign = "center"
  ctx.fillText(truncateText(ctx, data.scenarioTitle, 900), CANVAS_WIDTH / 2, 260)

  // ── Category + domain ──
  ctx.font = "16px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
  ctx.fillText(`Incident Response · ${data.category}`, CANVAS_WIDTH / 2, 300)

  // ── Stats row ──
  const statsY = 380
  const colWidth = 240
  const startX = (CANVAS_WIDTH - colWidth * 4) / 2

  drawStat(ctx, startX + colWidth * 0, statsY, "SCORE", `${data.score}/${data.maxScore}`, levelColor)
  drawStat(ctx, startX + colWidth * 1, statsY, "NIVEL", data.level, levelColor)
  drawStat(ctx, startX + colWidth * 2, statsY, "TIEMPO", formatTime(data.timeSec), "rgba(255,255,255,0.6)")
  drawStat(ctx, startX + colWidth * 3, statsY, "FORTALEZA", data.dominantSkill, "#22c55e")

  // ── Player name ──
  ctx.font = "bold 20px monospace"
  ctx.fillStyle = "#e4e4e7"
  ctx.textAlign = "center"
  ctx.fillText(data.playerName, CANVAS_WIDTH / 2, 480)

  // ── Date ──
  ctx.font = "12px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)"
  ctx.fillText(data.date, CANVAS_WIDTH / 2, 510)

  // ── Footer ──
  ctx.font = "11px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)"
  ctx.fillText("cyb3rchallenge.com", CANVAS_WIDTH / 2, CANVAS_HEIGHT - 40)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error("Failed to generate PNG"))
      },
      "image/png",
      1.0
    )
  })
}

/**
 * Share or download the certificate.
 * Uses Web Share API if available, falls back to download.
 */
export async function shareCertificate(data: CertificateData): Promise<"shared" | "downloaded"> {
  const blob = await renderCertificateToBlob(data)
  const file = new File([blob], `cyb3rchallenge-${data.level.toLowerCase()}.png`, { type: "image/png" })

  // Try Web Share API (mobile + modern browsers)
  if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: `CyberChallenge — ${data.level}`,
      text: `Completé "${data.scenarioTitle}" con nivel ${data.level} en CyberChallenge`,
      files: [file],
    })
    return "shared"
  }

  // Fallback: download
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  return "downloaded"
}

// ─── Canvas Helpers ──────────────────────────────────────────────────────────

function drawStat(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, value: string, valueColor: string): void {
  ctx.textAlign = "center"
  ctx.font = "10px monospace"
  ctx.fillStyle = "rgba(255, 255, 255, 0.3)"
  ctx.fillText(label, x + 120, y)

  ctx.font = "bold 18px monospace"
  ctx.fillStyle = valueColor
  ctx.fillText(value, x + 120, y + 30)
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const measured = ctx.measureText(text)
  if (measured.width <= maxWidth) return text
  let truncated = text
  while (ctx.measureText(truncated + "...").width > maxWidth && truncated.length > 0) {
    truncated = truncated.slice(0, -1)
  }
  return truncated + "..."
}

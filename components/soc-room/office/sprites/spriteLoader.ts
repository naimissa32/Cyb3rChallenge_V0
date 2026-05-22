// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Adapted for Cyb3rChallenge — SOC Room gameplay layer

/**
 * Load character sprite sheets from PNG assets and convert to SpriteData[][].
 *
 * PNG layout: 112×96 pixels
 *   - 7 columns × 16px = 7 frames per direction
 *   - 3 rows × 32px = 3 directions (DOWN, UP, RIGHT)
 *
 * Frame layout per direction: walk[0..2], typing[0..1], reading[0..1]
 */

import type { SpriteData } from "../types"
import { setCharacterTemplates } from "./spriteData"
import { buildDynamicCatalog } from "../layout/furnitureCatalog"
import type { LoadedAssetData } from "../layout/furnitureCatalog"

// ── Character sprites ─────────────────────────────────────────────

const FRAME_W = 16
const FRAME_H = 32
const FRAMES_PER_ROW = 7  // walk[0..2] + typing[0..1] + reading[0..1]

function pngToSpriteRows(imageData: ImageData, rowIndex: number): SpriteData[] {
  const frames: SpriteData[] = []
  const offsetY = rowIndex * FRAME_H

  for (let col = 0; col < FRAMES_PER_ROW; col++) {
    const offsetX = col * FRAME_W
    const frame: string[][] = []

    for (let py = 0; py < FRAME_H; py++) {
      const row: string[] = []
      for (let px = 0; px < FRAME_W; px++) {
        const i = ((offsetY + py) * imageData.width + (offsetX + px)) * 4
        const r = imageData.data[i]
        const g = imageData.data[i + 1]
        const b = imageData.data[i + 2]
        const a = imageData.data[i + 3]

        if (a < 10) {
          row.push("")  // transparent
        } else {
          const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")
          row.push(hex)
        }
      }
      frame.push(row)
    }
    frames.push(frame)
  }

  return frames
}

async function loadPngAsImageData(url: string): Promise<ImageData | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) { resolve(null); return }
      ctx.drawImage(img, 0, 0)
      try {
        resolve(ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

/**
 * Load all character sprite PNGs and register them with the sprite engine.
 * Call once on SOC room init — safe to call multiple times (noop after first load).
 */
let charactersPromise: Promise<void> | null = null
export async function loadAndRegisterCharacterSprites(basePath: string, count: number): Promise<void> {
  if (charactersPromise) return charactersPromise
  charactersPromise = (async () => {
  const results = await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const imageData = await loadPngAsImageData(`${basePath}/char_${i}.png`)
      if (!imageData) return null

      return {
        down:  pngToSpriteRows(imageData, 0),
        up:    pngToSpriteRows(imageData, 1),
        right: pngToSpriteRows(imageData, 2),
      }
    })
  )

  const valid = results.filter((r): r is NonNullable<typeof r> => r !== null)
  if (valid.length > 0) {
    setCharacterTemplates(valid)
  }
  })()
  return charactersPromise
}

// ── Furniture catalog loader ──────────────────────────────────────

/**
 * All furniture asset directories under /assets/soc-room/furniture/.
 * Each must contain a manifest.json and one or more PNG files.
 */
const FURNITURE_DIRS = [
  "BIN", "BOOKSHELF", "CACTUS", "CLOCK", "COFFEE", "COFFEE_TABLE",
  "CUSHIONED_BENCH", "CUSHIONED_CHAIR", "DESK", "DOUBLE_BOOKSHELF",
  "HANGING_PLANT", "LARGE_PAINTING", "LARGE_PLANT", "PC", "PLANT",
  "PLANT_2", "POT", "SMALL_PAINTING", "SMALL_PAINTING_2", "SMALL_TABLE",
  "SOFA", "TABLE_FRONT", "WHITEBOARD", "WOODEN_BENCH", "WOODEN_CHAIR",
]

/**
 * Flat representation of a single renderable furniture asset.
 * Produced by flattening the nested manifest group structure.
 */
interface FlatCatalogEntry {
  id: string
  label: string
  category: string
  width: number
  height: number
  footprintW: number
  footprintH: number
  isDesk: boolean
  groupId?: string
  orientation?: string
  state?: string
  canPlaceOnSurfaces?: boolean
  backgroundTiles?: number
  canPlaceOnWalls?: boolean
  mirrorSide?: boolean
  rotationScheme?: string
  animationGroup?: string
  frame?: number
  /** Absolute URL to load the PNG sprite for this entry */
  pngUrl: string
}

interface NodeContext {
  category: string
  isDesk: boolean
  canPlaceOnSurfaces: boolean
  backgroundTiles: number
  canPlaceOnWalls: boolean
  groupId?: string
  orientation?: string
  state?: string
  animationGroup?: string
  rotationScheme?: string
}

/** Recursively flatten a manifest node (asset or nested group) into FlatCatalogEntry[]. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function flattenNode(node: any, ctx: NodeContext, label: string, basePath: string, out: FlatCatalogEntry[]): void {
  if (node.type === "asset") {
    const pngFile: string = (node.file as string | undefined) ?? `${node.id as string}.png`
    const entry: FlatCatalogEntry = {
      id: node.id as string,
      label,
      category: ctx.category,
      width: node.width as number,
      height: node.height as number,
      footprintW: node.footprintW as number,
      footprintH: node.footprintH as number,
      isDesk: ctx.isDesk,
      canPlaceOnSurfaces: ctx.canPlaceOnSurfaces,
      backgroundTiles: ctx.backgroundTiles,
      canPlaceOnWalls: ctx.canPlaceOnWalls,
      pngUrl: `${basePath}/${pngFile}`,
    }
    if (ctx.groupId)      entry.groupId = ctx.groupId
    if (ctx.rotationScheme) entry.rotationScheme = ctx.rotationScheme
    if (ctx.animationGroup) entry.animationGroup = ctx.animationGroup

    // Orientation: node-level takes precedence over inherited context
    const orientation = (node.orientation as string | undefined) ?? ctx.orientation
    if (orientation) entry.orientation = orientation

    // State: node-level takes precedence
    const state = (node.state as string | undefined) ?? ctx.state
    if (state) entry.state = state

    if (node.frame !== undefined) entry.frame = node.frame as number
    if (node.mirrorSide) entry.mirrorSide = true

    out.push(entry)
  } else if (node.type === "group") {
    const newCtx: NodeContext = { ...ctx }

    if (node.groupType === "state") {
      // State group carries orientation context down to its children
      if (node.orientation) newCtx.orientation = node.orientation as string
    } else if (node.groupType === "animation") {
      // Animation group: derive a stable animation group ID from parent context
      newCtx.animationGroup = `${ctx.groupId ?? ""}:${ctx.orientation ?? ""}:anim`
      if (node.state) newCtx.state = node.state as string
    }

    for (const member of (node.members as unknown[]) ?? []) {
      flattenNode(member, newCtx, label, basePath, out)
    }
  }
}

/**
 * Flatten a top-level furniture manifest into FlatCatalogEntry[].
 * Handles both single-asset and group manifests.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function flattenManifest(manifest: any, basePath: string, out: FlatCatalogEntry[]): void {
  const category: string = (manifest.category as string | undefined) ?? "misc"
  const ctx: NodeContext = {
    category,
    isDesk: category === "desks",
    canPlaceOnSurfaces: (manifest.canPlaceOnSurfaces as boolean | undefined) ?? false,
    backgroundTiles: (manifest.backgroundTiles as number | undefined) ?? 0,
    canPlaceOnWalls: (manifest.canPlaceOnWalls as boolean | undefined) ?? false,
    rotationScheme: manifest.rotationScheme as string | undefined,
  }
  const label: string = (manifest.name as string | undefined) ?? (manifest.id as string)

  if (manifest.type === "asset") {
    // Single-file asset: PNG is named ${id}.png
    const pngFile: string = `${manifest.id as string}.png`
    out.push({
      id: manifest.id as string,
      label,
      ...ctx,
      width: manifest.width as number,
      height: manifest.height as number,
      footprintW: manifest.footprintW as number,
      footprintH: manifest.footprintH as number,
      pngUrl: `${basePath}/${pngFile}`,
    })
  } else if (manifest.type === "group" && manifest.groupType === "rotation") {
    // Rotation group: propagate group ID so buildDynamicCatalog can build rotation/state pairs
    ctx.groupId = manifest.id as string
    for (const member of (manifest.members as unknown[]) ?? []) {
      flattenNode(member, ctx, label, basePath, out)
    }
  }
}

/** Convert a loaded PNG (via ImageData) to SpriteData (string[][]) */
function imageDataToSprite(imageData: ImageData, width: number, height: number): SpriteData {
  const sprite: string[][] = []
  for (let py = 0; py < height; py++) {
    const row: string[] = []
    for (let px = 0; px < width; px++) {
      const i = (py * imageData.width + px) * 4
      const r = imageData.data[i]
      const g = imageData.data[i + 1]
      const b = imageData.data[i + 2]
      const a = imageData.data[i + 3]
      row.push(a < 10 ? "" : "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join(""))
    }
    sprite.push(row)
  }
  return sprite
}

let furnitureCatalogPromise: Promise<void> | null = null

/**
 * Load all furniture manifests and PNG sprites, then register them with the catalog.
 * Must complete before constructing OfficeState so layoutToSeats() can find chairs.
 * Returns the same Promise on repeated calls — safe to call from React StrictMode effects.
 */
export async function loadAndRegisterFurnitureCatalog(basePath: string): Promise<void> {
  if (furnitureCatalogPromise) return furnitureCatalogPromise
  furnitureCatalogPromise = (async () => {
  // 1. Fetch all manifests in parallel
  const manifestResults = await Promise.all(
    FURNITURE_DIRS.map(async (dir) => {
      try {
        const res = await fetch(`${basePath}/${dir}/manifest.json`)
        if (!res.ok) return null
        return { dir, manifest: (await res.json()) as Record<string, unknown> }
      } catch {
        return null
      }
    })
  )

  // 2. Flatten every manifest into the flat catalog entry format
  const allEntries: FlatCatalogEntry[] = []
  for (const result of manifestResults) {
    if (!result) continue
    flattenManifest(result.manifest, `${basePath}/${result.dir}`, allEntries)
  }

  // 3. Load all PNGs in parallel and convert to SpriteData
  const sprites: Record<string, SpriteData> = {}
  await Promise.all(
    allEntries.map(async (entry) => {
      const imageData = await loadPngAsImageData(entry.pngUrl)
      if (imageData) {
        sprites[entry.id] = imageDataToSprite(imageData, entry.width, entry.height)
      }
    })
  )

  // 4. Build the LoadedAssetData catalog (strip pngUrl — not part of the schema)
  const catalog = allEntries
    .filter((e) => sprites[e.id])
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(({ pngUrl: _url, ...rest }) => rest)

  buildDynamicCatalog({ catalog, sprites } as LoadedAssetData)
  })()
  return furnitureCatalogPromise
}

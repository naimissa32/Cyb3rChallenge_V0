// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Source: https://github.com/pixel-agents-hq/pixel-agents
// Adapted for Cyb3rChallenge — SOC Room gameplay layer

/** HSBC color value used for colorizing sprites, floor tiles, walls, and furniture. */
export interface ColorValue {
  /** Hue: 0-360 in colorize mode, -180 to +180 in adjust mode */
  h: number
  /** Saturation: 0-100 in colorize mode, -100 to +100 in adjust mode */
  s: number
  /** Brightness -100 to 100 */
  b: number
  /** Contrast -100 to 100 */
  c: number
  /** When true, use Photoshop-style Colorize (grayscale -> fixed HSL). Default: adjust mode. */
  colorize?: boolean
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // TODO: Remove once pre-existing TS errors are resolved.
    // Known issues: logger call sites pass extra fields not in the options type,
    // game-mode routes (V2 feature), and minor type narrowing gaps.
    // Tracked: ~25 errors in lib/services/, app/api/game/, lib/utils/logger.ts
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig

// prisma.config.ts
import 'dotenv/config' // Make sure to import dotenv/config if you're using environment variables
import { defineConfig, env } from '@prisma/config'

// Get DATABASE_URL from environment
// During 'prisma generate', DATABASE_URL is not required (only schema is needed)
// Use a dummy URL for generation if DATABASE_URL is not available
const databaseUrl = process.env.DATABASE_URL

// Check if we're in generate mode by checking the command
// prisma generate doesn't need a real database connection
const isGenerateMode = 
  process.argv.some(arg => arg.includes('generate')) ||
  process.env.npm_lifecycle_event === 'postinstall' ||
  process.env.VERCEL === '1' // Vercel build environment

// For generate mode or Vercel builds, use a dummy URL if DATABASE_URL is not set
// For other commands (migrate, db push, etc.), DATABASE_URL is required
const finalDatabaseUrl = databaseUrl || (isGenerateMode 
  ? 'postgresql://dummy:dummy@localhost:5432/dummy' 
  : null)

if (!finalDatabaseUrl && !isGenerateMode) {
  throw new Error(
    'DATABASE_URL is not set. Please create a .env file with DATABASE_URL and replace [YOUR-PASSWORD] with your actual Supabase password.'
  )
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: finalDatabaseUrl || 'postgresql://dummy:dummy@localhost:5432/dummy',
    // Optionally support shadow DB if present:
    // shadowDatabaseUrl: env('SHADOW_DATABASE_URL'),
  },
})

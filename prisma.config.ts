// prisma.config.ts
import 'dotenv/config' // Make sure to import dotenv/config if you're using environment variables
import { defineConfig, env } from '@prisma/config'

// Get DATABASE_URL from environment
// During 'prisma generate', DATABASE_URL is not required (only schema is needed)
// Use a dummy URL for generation if DATABASE_URL is not available
const databaseUrl = process.env.DATABASE_URL

// Check if we're in generate mode (prisma generate doesn't need a real DB URL)
const isGenerateMode = process.argv.includes('generate') || process.argv.includes('prisma generate')

// For generate mode, use a dummy URL if DATABASE_URL is not set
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

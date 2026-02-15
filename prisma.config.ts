// prisma.config.ts
import 'dotenv/config' // Make sure to import dotenv/config if you're using environment variables
import { defineConfig, env } from '@prisma/config'

// Get DATABASE_URL from environment
// If not set, use the Supabase URL from .env (user must replace [YOUR-PASSWORD])
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL is not set. Please create a .env file with DATABASE_URL and replace [YOUR-PASSWORD] with your actual Supabase password.'
  )
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: databaseUrl,
    // Optionally support shadow DB if present:
    // shadowDatabaseUrl: env('SHADOW_DATABASE_URL'),
  },
})

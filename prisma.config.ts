// prisma.config.ts
import 'dotenv/config' // Make sure to import dotenv/config if you're using environment variables
import { defineConfig, env } from '@prisma/config'

// Supabase requires TWO connection URLs:
//   DATABASE_URL  — Transaction pooler (port 6543) for the Prisma client in the app
//   DIRECT_URL    — Direct connection (port 5432) for prisma migrate / db push
//
// Get both from Supabase Dashboard → Settings → Database → Connection strings

const databaseUrl = process.env.DATABASE_URL
const directUrl   = process.env.DIRECT_URL

const isGenerateMode =
  process.argv.some(arg => arg.includes('generate')) ||
  process.env.npm_lifecycle_event === 'postinstall' ||
  process.env.VERCEL === '1'

const DUMMY = 'postgresql://dummy:dummy@localhost:5432/dummy'

const finalDatabaseUrl = databaseUrl || (isGenerateMode ? DUMMY : null)
const finalDirectUrl   = directUrl   || (isGenerateMode ? DUMMY : finalDatabaseUrl)

if (!finalDatabaseUrl && !isGenerateMode) {
  throw new Error(
    'DATABASE_URL is not set. Add it to .env.local with the Supabase Transaction Pooler URL.'
  )
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url:       finalDatabaseUrl || DUMMY,
    // directUrl is used by prisma migrate — must be the direct (non-pooler) connection
    directUrl: finalDirectUrl   || DUMMY,
  },
})

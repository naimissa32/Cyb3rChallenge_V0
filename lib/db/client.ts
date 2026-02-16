import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  pool: Pool | undefined
  adapter: PrismaPg | undefined
}

/**
 * Get or create Prisma client instance
 * Uses lazy initialization to avoid errors during build time
 * when DATABASE_URL might not be available
 */
function getPrismaClient(): PrismaClient {
  // Return existing client if available
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma
  }

  // Validate DATABASE_URL only when actually creating the client
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set.')
  }

  // Create pool and adapter
  const pool = globalForPrisma.pool ?? new Pool({ connectionString })
  const adapter = globalForPrisma.adapter ?? new PrismaPg(pool)

  // Store pool and adapter for reuse
  if (!globalForPrisma.pool) globalForPrisma.pool = pool
  if (!globalForPrisma.adapter) globalForPrisma.adapter = adapter

  // Create Prisma client
  const prisma = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

  // Store in global for reuse (especially in development to avoid multiple instances)
  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma
  }

  return prisma
}

// Export a getter function that creates the client lazily
// This allows the module to be imported during build without requiring DATABASE_URL
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient()
    const value = (client as any)[prop]
    // If it's a function, bind it to the client
    if (typeof value === 'function') {
      return value.bind(client)
    }
    return value
  },
})

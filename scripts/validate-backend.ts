/**
 * Backend Validation Script
 * 
 * Validates that all backend components are properly configured and working.
 */

// Load environment variables first (before importing modules that require them)
// Load .env.local first (Next.js priority), then .env as fallback
import { config } from 'dotenv'
import { existsSync } from 'fs'
import { resolve } from 'path'

// Load .env.local if it exists (Next.js standard), otherwise load .env
const envLocalPath = resolve(process.cwd(), '.env.local')
const envPath = resolve(process.cwd(), '.env')

if (existsSync(envLocalPath)) {
  config({ path: envLocalPath })
} else if (existsSync(envPath)) {
  config({ path: envPath })
} else {
  // Try default .env loading
  config()
}

interface ValidationResult {
  name: string
  status: 'pass' | 'fail' | 'warning'
  message: string
}

const results: ValidationResult[] = []

function addResult(name: string, status: 'pass' | 'fail' | 'warning', message: string) {
  results.push({ name, status, message })
  const icon = status === 'pass' ? '✅' : status === 'fail' ? '❌' : '⚠️'
  console.log(`${icon} ${name}: ${message}`)
}

async function validateDatabase() {
  if (!process.env.DATABASE_URL) {
    addResult('Database Connection', 'fail', 'DATABASE_URL not set')
    return
  }

  try {
    // Dynamic import - this will fail if DATABASE_URL is not set in lib/db/client.ts
    const dbModule = await import('@/lib/db/client')
    const { prisma } = dbModule
    
    // Try to connect to database
    await prisma.$connect()
    addResult('Database Connection', 'pass', 'Successfully connected to database')

    // Try a simple query
    await prisma.$queryRaw`SELECT 1`
    addResult('Database Query', 'pass', 'Database queries are working')

    await prisma.$disconnect()
  } catch (error) {
    // Check if error is about DATABASE_URL not being set
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (errorMessage.includes('DATABASE_URL')) {
      addResult('Database Connection', 'fail', 'DATABASE_URL not set or invalid')
    } else {
      addResult(
        'Database Connection',
        'fail',
        `Failed to connect: ${errorMessage}`
      )
    }
  }
}

function validateEnvironmentVariables() {
  const required = ['DATABASE_URL']
  const optional = ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'NVD_API_KEY']

  // Check required
  for (const varName of required) {
    if (process.env[varName]) {
      addResult(`Environment: ${varName}`, 'pass', 'Configured')
    } else {
      addResult(`Environment: ${varName}`, 'fail', 'Missing (required)')
    }
  }

  // Check optional
  for (const varName of optional) {
    if (process.env[varName]) {
      addResult(`Environment: ${varName}`, 'pass', 'Configured')
    } else {
      addResult(`Environment: ${varName}`, 'warning', 'Not configured (optional)')
    }
  }
}

async function validateLLMProviders() {
  try {
    const { isOpenAIConfigured } = await import('@/lib/llm/openai-client')
    const { isAnthropicConfigured } = await import('@/lib/llm/anthropic-client')

    const openaiConfigured = isOpenAIConfigured()
    const anthropicConfigured = isAnthropicConfigured()

    if (openaiConfigured) {
      addResult('LLM Provider: OpenAI', 'pass', 'Configured')
    } else {
      addResult('LLM Provider: OpenAI', 'warning', 'Not configured')
    }

    if (anthropicConfigured) {
      addResult('LLM Provider: Anthropic', 'pass', 'Configured')
    } else {
      addResult('LLM Provider: Anthropic', 'warning', 'Not configured')
    }

    if (!openaiConfigured && !anthropicConfigured) {
      addResult('LLM Providers', 'fail', 'At least one LLM provider is required')
    } else {
      addResult('LLM Providers', 'pass', 'At least one provider is configured')
    }
  } catch (error) {
    addResult(
      'LLM Providers',
      'warning',
      `Could not check LLM providers: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

async function validatePrismaSchema() {
  if (!process.env.DATABASE_URL) {
    addResult('Prisma Schema', 'warning', 'Prisma client not available (DATABASE_URL not set)')
    return
  }

  try {
    const dbModule = await import('@/lib/db/client')
    const { prisma } = dbModule
    
    // Check if we can access Prisma models
    const models = Object.keys(prisma).filter(
      (key) => !key.startsWith('_') && !key.startsWith('$')
    )

    const expectedModels = [
      'challenge',
      'question',
      'option',
      'gameSession',
      'player',
      'response',
      'researchCache',
      'conversationSession',
    ]

    const missingModels = expectedModels.filter(
      (model) => !models.includes(model)
    )

    if (missingModels.length === 0) {
      addResult('Prisma Schema', 'pass', 'All expected models are available')
    } else {
      addResult(
        'Prisma Schema',
        'warning',
        `Missing models: ${missingModels.join(', ')}`
      )
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (errorMessage.includes('DATABASE_URL')) {
      addResult('Prisma Schema', 'warning', 'Prisma client not available (DATABASE_URL not set)')
    } else {
      addResult(
        'Prisma Schema',
        'fail',
        `Error checking schema: ${errorMessage}`
      )
    }
  }
}

async function main() {
  console.log('🔍 Validating Backend Configuration...\n')

  // Validate environment variables first
  validateEnvironmentVariables()
  console.log('')

  // Validate database (only if DATABASE_URL is set)
  await validateDatabase()
  console.log('')

  // Validate Prisma schema (only if DATABASE_URL is set)
  await validatePrismaSchema()
  console.log('')

  // Validate LLM providers
  await validateLLMProviders()
  console.log('')

  // Summary
  const passed = results.filter((r) => r.status === 'pass').length
  const failed = results.filter((r) => r.status === 'fail').length
  const warnings = results.filter((r) => r.status === 'warning').length

  console.log('\n📊 Summary:')
  console.log(`✅ Passed: ${passed}`)
  console.log(`⚠️  Warnings: ${warnings}`)
  console.log(`❌ Failed: ${failed}`)

  if (failed > 0) {
    console.log('\n❌ Validation failed. Please fix the errors above.')
    process.exit(1)
  } else if (warnings > 0) {
    console.log('\n⚠️  Validation passed with warnings.')
    process.exit(0)
  } else {
    console.log('\n✅ All validations passed!')
    process.exit(0)
  }
}

main().catch((error) => {
  console.error('❌ Validation script error:', error)
  process.exit(1)
})

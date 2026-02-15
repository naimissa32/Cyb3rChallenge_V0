/**
 * Test Setup
 * 
 * Global test configuration and mocks
 */

import { beforeAll, afterAll, vi } from 'vitest'

// Mock environment variables (set before any imports)
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/test'
process.env.NODE_ENV = 'test'
process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'test-openai-key'
process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || 'test-anthropic-key'
process.env.NVD_API_KEY = process.env.NVD_API_KEY || 'test-nvd-key'

// Mock console methods to reduce noise in tests (but keep them functional for debugging)
// Only mock in specific tests if needed

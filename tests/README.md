# Testing Guide - Cyb3rChallenge

This directory contains all tests for the Cyb3rChallenge backend.

## 📁 Structure

```
tests/
├── setup.ts                          # Global test configuration
├── research/
│   ├── nvd-api.test.ts              # NVD API client tests
│   └── rss-feeds.test.ts            # RSS feed parsing tests
├── llm/
│   └── prompt-builder.test.ts       # Prompt building logic tests
├── services/
│   └── chat-orchestrator.test.ts    # Chat orchestrator service tests
└── integration/
    ├── research-agent.test.ts        # Complete research flow tests
    └── challenge-generation.test.ts  # Complete challenge generation tests
```

## 🚀 Running Tests

### Install Dependencies

First, install the testing dependencies:

```bash
pnpm add -D vitest @vitest/ui @vitest/coverage-v8 happy-dom tsx
```

### Run Tests

```bash
# Run tests in watch mode
pnpm test

# Run tests once
pnpm test:run

# Run tests with UI
pnpm test:ui

# Run tests with coverage
pnpm test:coverage
```

## 📝 Test Categories

### Unit Tests

- **`tests/research/nvd-api.test.ts`**: Tests for NVD API client
  - API querying
  - Error handling
  - API key support
  - Time range parsing

- **`tests/research/rss-feeds.test.ts`**: Tests for RSS feed parsing
  - RSS XML parsing
  - Error handling
  - Keyword filtering

- **`tests/llm/prompt-builder.test.ts`**: Tests for prompt building
  - Prompt construction
  - Research context inclusion
  - Parameter handling

- **`tests/services/chat-orchestrator.test.ts`**: Tests for chat orchestrator
  - Session creation
  - State management
  - Stage transitions

### Integration Tests

- **`tests/integration/research-agent.test.ts`**: Complete research flow
  - Multiple API coordination
  - Cache usage
  - Error handling

- **`tests/integration/challenge-generation.test.ts`**: Complete challenge generation
  - End-to-end generation flow
  - LLM provider fallback
  - Challenge validation

## 🔧 Configuration

Tests are configured in `vitest.config.ts`:

- **Environment**: Node.js (for backend tests)
- **Coverage**: v8 provider
- **Path aliases**: `@/` resolves to project root

## 🎯 Writing New Tests

### Example Unit Test

```typescript
import { describe, it, expect, vi } from 'vitest'
import { myFunction } from '@/lib/my-module'

describe('My Module', () => {
  it('should do something', () => {
    const result = myFunction('input')
    expect(result).toBe('expected')
  })
})
```

### Example Integration Test

```typescript
import { describe, it, expect, vi } from 'vitest'
import { performCompleteFlow } from '@/lib/services/my-service'

// Mock external dependencies
vi.mock('@/lib/external-api', () => ({
  callExternalAPI: vi.fn(),
}))

describe('Complete Flow Integration', () => {
  it('should complete the full flow', async () => {
    const result = await performCompleteFlow()
    expect(result.success).toBe(true)
  })
})
```

## ✅ Validation Script

Run the backend validation script:

```bash
pnpm run validate-backend
```

This script checks:
- ✅ Environment variables
- ✅ Database connection
- ✅ Prisma schema
- ✅ LLM provider configuration

## 📊 Coverage Goals

- **Unit Tests**: >80% coverage
- **Integration Tests**: Cover all critical flows
- **Critical Paths**: 100% coverage

## 🐛 Debugging Tests

### Run Single Test File

```bash
pnpm test tests/research/nvd-api.test.ts
```

### Run Tests Matching Pattern

```bash
pnpm test --grep "NVD API"
```

### Debug Mode

```bash
pnpm test --inspect-brk
```

## 📚 Resources

- [Vitest Documentation](https://vitest.dev/)
- [Testing Best Practices](https://vitest.dev/guide/best-practices.html)

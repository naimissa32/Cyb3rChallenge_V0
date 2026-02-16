# Implementación de Token Tracking

## 🎯 Objetivo

Agregar tracking de tokens y costos a cada generación de challenge para:
- Monitorear costos reales
- Optimizar basado en datos
- Alertar cuando se acerca al límite

## 📝 Plan de Implementación

### **Paso 1: Agregar Interface de Token Usage**

```typescript
// types/llm.ts
export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  costUSD: number
  provider: 'openai' | 'anthropic'
  model: string
  timestamp: Date
}
```

### **Paso 2: Extraer Tokens de Respuestas**

**OpenAI**:
```typescript
const usage = response.usage
const tokenUsage: TokenUsage = {
  inputTokens: usage.prompt_tokens,
  outputTokens: usage.completion_tokens,
  totalTokens: usage.total_tokens,
  costUSD: calculateOpenAICost(usage),
  provider: 'openai',
  model: 'gpt-4o',
  timestamp: new Date()
}
```

**Anthropic**:
```typescript
const usage = response.usage
const tokenUsage: TokenUsage = {
  inputTokens: usage.input_tokens,
  outputTokens: usage.output_tokens,
  totalTokens: usage.input_tokens + usage.output_tokens,
  costUSD: calculateAnthropicCost(usage),
  provider: 'anthropic',
  model: 'claude-3-5-sonnet-20241022',
  timestamp: new Date()
}
```

### **Paso 3: Funciones de Cálculo de Costo**

```typescript
// lib/utils/cost-calculator.ts

const OPENAI_PRICING = {
  'gpt-4o': {
    input: 2.50 / 1_000_000,  // $2.50 per 1M tokens
    output: 10.00 / 1_000_000 // $10.00 per 1M tokens
  }
}

const ANTHROPIC_PRICING = {
  'claude-3-5-sonnet-20241022': {
    input: 3.00 / 1_000_000,  // $3.00 per 1M tokens
    output: 15.00 / 1_000_000 // $15.00 per 1M tokens
  }
}

export function calculateOpenAICost(usage: { prompt_tokens: number; completion_tokens: number }, model: string = 'gpt-4o'): number {
  const pricing = OPENAI_PRICING[model]
  if (!pricing) return 0
  
  const inputCost = usage.prompt_tokens * pricing.input
  const outputCost = usage.completion_tokens * pricing.output
  return inputCost + outputCost
}

export function calculateAnthropicCost(usage: { input_tokens: number; output_tokens: number }, model: string = 'claude-3-5-sonnet-20241022'): number {
  const pricing = ANTHROPIC_PRICING[model]
  if (!pricing) return 0
  
  const inputCost = usage.input_tokens * pricing.input
  const outputCost = usage.output_tokens * pricing.output
  return inputCost + outputCost
}
```

### **Paso 4: Guardar en Metadata del Challenge**

```typescript
// En chat-orchestrator.ts al guardar challenge
const savedChallenge = await prisma.challenge.create({
  data: {
    // ... otros campos
    metadata: JSON.stringify({
      tokenUsage: generationResult.tokenUsage,
      generationTime: totalDuration,
      provider: generationResult.provider,
    })
  }
})
```

### **Paso 5: Dashboard de Costos (Futuro)**

```typescript
// API endpoint para obtener costos
GET /api/analytics/costs
{
  totalCost: number
  costByProvider: { openai: number; anthropic: number }
  costByChallenge: Array<{ challengeId: string; cost: number }>
  averageCostPerChallenge: number
}
```

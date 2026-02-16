# Análisis de Costos: Generación de Challenges con LLM

## 📊 Resumen Ejecutivo

Este documento calcula el costo por challenge generado y cuántos intentos permite una inversión de $5 USD en cada plataforma de LLM.

---

## 🔍 Análisis del Código

### **Modelos Utilizados**

**OpenAI**:
- Modelo: `gpt-4o`
- Max tokens output: `4000`
- Configuración: `lib/llm/openai-client.ts`

**Anthropic**:
- Modelo: `claude-3-5-sonnet-20241022`
- Max tokens output: `4000`
- Configuración: `lib/llm/anthropic-client.ts`

### **Estructura del Prompt**

El prompt incluye:
1. **System Prompt**: ~200 tokens
2. **Research Context**: ~1500-3000 tokens (CVEs, incidents, attack structure, resolution, context)
3. **User Request**: ~100 tokens
4. **Instructions**: ~500 tokens
5. **Examples**: ~400 tokens

**Total Input Tokens Estimado**: ~2,700 - 4,200 tokens

### **Respuesta Generada**

La respuesta incluye:
- Title: ~20 tokens
- Scenario: ~300-500 tokens
- Questions (5 típicas): ~200-300 tokens cada una = ~1,000-1,500 tokens
- Explanations: ~100-200 tokens cada una = ~500-1,000 tokens
- Research Sources: ~50 tokens

**Total Output Tokens Estimado**: ~1,870 - 3,070 tokens (promedio: ~2,500 tokens)

---

## 💰 Precios Actuales (Febrero 2025)

### **OpenAI GPT-4o**

**Precios** (según OpenAI Pricing):
- Input: **$2.50 por 1M tokens** = $0.0025 por 1K tokens
- Output: **$10.00 por 1M tokens** = $0.01 por 1K tokens

**Fuente**: https://openai.com/api/pricing/

### **Anthropic Claude 3.5 Sonnet**

**Precios** (según Anthropic Pricing):
- Input: **$3.00 por 1M tokens** = $0.003 por 1K tokens
- Output: **$15.00 por 1M tokens** = $0.015 por 1K tokens

**Fuente**: https://www.anthropic.com/pricing

---

## 📐 Cálculo de Costo por Challenge

### **Escenario Promedio** (5 preguntas, research completo)

**Input Tokens**: ~3,500 tokens (promedio)
**Output Tokens**: ~2,500 tokens (promedio)

#### **Con OpenAI GPT-4o**:

```
Costo Input  = 3,500 tokens × $0.0025 / 1K = $0.00875
Costo Output = 2,500 tokens × $0.01 / 1K   = $0.025
─────────────────────────────────────────────────
Total por Challenge = $0.03375 ≈ $0.034
```

#### **Con Anthropic Claude 3.5 Sonnet**:

```
Costo Input  = 3,500 tokens × $0.003 / 1K  = $0.0105
Costo Output = 2,500 tokens × $0.015 / 1K = $0.0375
─────────────────────────────────────────────────
Total por Challenge = $0.048 ≈ $0.05
```

---

## 💵 Cuántos Intentos con $5 USD

### **OpenAI GPT-4o**:

```
$5.00 / $0.034 por challenge = 147 challenges
```

**Redondeando**: **~140-150 challenges** con $5 USD

### **Anthropic Claude 3.5 Sonnet**:

```
$5.00 / $0.05 por challenge = 100 challenges
```

**Redondeando**: **~95-100 challenges** con $5 USD

---

## 📊 Comparación Detallada

| Plataforma | Modelo | Costo/Challenge | Challenges con $5 | Ventaja |
|------------|--------|----------------|-------------------|---------|
| **OpenAI** | GPT-4o | **$0.034** | **~147** | ✅ Más económico |
| **Anthropic** | Claude 3.5 Sonnet | **$0.048** | **~100** | ✅ Mejor calidad (subjetivo) |

---

## 🎯 Escenarios Variables

### **Challenge Simple** (3 preguntas, research mínimo)

**Input**: ~2,000 tokens | **Output**: ~1,500 tokens

- **OpenAI**: $0.02 → **250 challenges con $5**
- **Anthropic**: $0.03 → **166 challenges con $5**

### **Challenge Complejo** (7 preguntas, research extenso)

**Input**: ~5,000 tokens | **Output**: ~3,500 tokens

- **OpenAI**: $0.06 → **83 challenges con $5**
- **Anthropic**: $0.08 → **62 challenges con $5**

### **Challenge Promedio** (5 preguntas, research completo)

**Input**: ~3,500 tokens | **Output**: ~2,500 tokens

- **OpenAI**: $0.034 → **147 challenges con $5** ✅
- **Anthropic**: $0.048 → **100 challenges con $5**

---

## 💡 Recomendaciones de Optimización

### **1. Reducir Input Tokens**

**Estrategias**:
- Limitar CVEs a top 3 (en lugar de 5)
- Truncar descriptions a 150 caracteres (en lugar de 200)
- Usar research data más compacto

**Ahorro estimado**: ~20-30% en input tokens

### **2. Reducir Output Tokens**

**Estrategias**:
- Limitar explicaciones a 2 oraciones (en lugar de 3)
- Reducir scenario a 2 párrafos (en lugar de 3)

**Ahorro estimado**: ~15-25% en output tokens

### **3. Cache de Prompts Similares**

**Estrategia**: Si un usuario pide un challenge similar a uno ya generado, sugerir reutilizar.

**Ahorro**: 100% en challenges duplicados

### **4. Modelos Más Económicos (Futuro)**

**Opciones**:
- **OpenAI GPT-4o-mini**: ~50% más barato que GPT-4o
- **Anthropic Claude 3 Haiku**: ~80% más barato que Sonnet

**Trade-off**: Calidad ligeramente menor, pero suficiente para muchos casos

---

## 📈 Proyección de Costos Mensuales

### **Escenario: 100 challenges/mes**

**OpenAI GPT-4o**:
```
100 challenges × $0.034 = $3.40/mes
```

**Anthropic Claude 3.5 Sonnet**:
```
100 challenges × $0.048 = $4.80/mes
```

### **Escenario: 500 challenges/mes**

**OpenAI GPT-4o**:
```
500 challenges × $0.034 = $17.00/mes
```

**Anthropic Claude 3.5 Sonnet**:
```
500 challenges × $0.048 = $24.00/mes
```

---

## 🛠️ Implementación de Tracking de Tokens

### **Mejora Recomendada: Agregar Token Tracking**

```typescript
// En lib/services/ai-llm-specialist.ts
interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  costUSD: number
  provider: 'openai' | 'anthropic'
}

// Guardar en metadata del challenge
const tokenUsage: TokenUsage = {
  inputTokens: response.usage.prompt_tokens,
  outputTokens: response.usage.completion_tokens,
  totalTokens: response.usage.total_tokens,
  costUSD: calculateCost(response.usage, provider),
  provider: usedProvider
}
```

**Beneficios**:
- Tracking preciso de costos
- Optimización basada en datos reales
- Alertas cuando se acerca al límite

---

## ✅ Conclusión

### **Con $5 USD puedes generar**:

- **OpenAI GPT-4o**: **~140-150 challenges** (promedio)
- **Anthropic Claude 3.5 Sonnet**: **~95-100 challenges** (promedio)

### **Recomendación**:

1. **Para desarrollo/testing**: Usar OpenAI GPT-4o (más económico)
2. **Para producción**: Usar el que tenga mejor calidad según tus tests
3. **Para optimizar**: Implementar cache y reducir tokens cuando sea posible
4. **Para escalar**: Considerar modelos más económicos (GPT-4o-mini, Claude Haiku) para casos simples

### **Próximos Pasos**:

1. Implementar token tracking en el código
2. Monitorear costos reales después de las primeras 10-20 generaciones
3. Ajustar estimaciones basadas en datos reales
4. Implementar optimizaciones (cache, reducción de tokens)

---

**Última actualización**: 2025-02-16
**Nota**: Los precios pueden variar. Verifica en las páginas oficiales de pricing antes de hacer cálculos finales.

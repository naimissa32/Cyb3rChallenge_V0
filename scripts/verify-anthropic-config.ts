/**
 * Script para verificar la configuración de Anthropic
 * 
 * Ejecutar con: npx tsx scripts/verify-anthropic-config.ts
 */

import { isAnthropicConfigured } from '../lib/llm/anthropic-client'
import { isOpenAIConfigured } from '../lib/llm/openai-client'

console.log('🔍 Verificando configuración de LLM...\n')

// Verificar Anthropic
const anthropicConfigured = isAnthropicConfigured()
console.log(`Anthropic (Claude): ${anthropicConfigured ? '✅ Configurado' : '❌ No configurado'}`)
if (anthropicConfigured) {
  console.log('   API Key encontrada en ANTHROPIC_API_KEY\n')
} else {
  console.log('   ⚠️  Agrega ANTHROPIC_API_KEY a tu archivo .env.local\n')
}

// Verificar OpenAI
const openaiConfigured = isOpenAIConfigured()
console.log(`OpenAI (GPT-4): ${openaiConfigured ? '✅ Configurado' : '❌ No configurado'}`)
if (openaiConfigured) {
  console.log('   API Key encontrada en OPENAI_API_KEY\n')
} else {
  console.log('   ℹ️  Opcional: Agrega OPENAI_API_KEY para usar GPT-4 como alternativa\n')
}

// Resumen
console.log('📊 Resumen:')
if (anthropicConfigured) {
  console.log('✅ Anthropic está listo para generar challenges')
  if (openaiConfigured) {
    console.log('✅ OpenAI también está disponible (fallback)')
  }
} else if (openaiConfigured) {
  console.log('✅ OpenAI está disponible')
  console.log('⚠️  Recomendado: Configura Anthropic para mejor rendimiento')
} else {
  console.log('❌ No hay LLMs configurados')
  console.log('   Necesitas configurar al menos ANTHROPIC_API_KEY o OPENAI_API_KEY')
}

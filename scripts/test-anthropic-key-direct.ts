#!/usr/bin/env tsx
/**
 * Test Directo de API Key de Anthropic
 * 
 * Prueba la API key directamente con Anthropic para verificar si funciona.
 */

import Anthropic from '@anthropic-ai/sdk'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { existsSync } from 'fs'

// Cargar variables de entorno
const envLocalPath = path.join(process.cwd(), '.env.local')
const envPath = path.join(process.cwd(), '.env')

if (existsSync(envLocalPath)) {
  console.log('📁 Cargando .env.local...')
  dotenv.config({ path: envLocalPath })
} else if (existsSync(envPath)) {
  console.log('📁 Cargando .env...')
  dotenv.config({ path: envPath })
} else {
  console.log('⚠️  No se encontró .env.local ni .env')
  process.exit(1)
}

// Priority: ANTHROPIC_API_KEY_2 > ANTHROPIC_API_KEY
const rawKey = process.env.ANTHROPIC_API_KEY_2 || process.env.ANTHROPIC_API_KEY
const usingKey2 = !!process.env.ANTHROPIC_API_KEY_2

console.log('\n🔍 Análisis de la API Key\n')
console.log('=' .repeat(60))

if (!rawKey) {
  console.log('❌ ERROR: ANTHROPIC_API_KEY_2 o ANTHROPIC_API_KEY no encontrada')
  console.log('   Verifica que tengas al menos una de estas variables en tu .env:')
  console.log('   - ANTHROPIC_API_KEY_2="sk-ant-..." (recomendado)')
  console.log('   - ANTHROPIC_API_KEY="sk-ant-..." (fallback)')
  process.exit(1)
}

if (usingKey2) {
  console.log('✅ Usando ANTHROPIC_API_KEY_2 (prioridad)')
} else {
  console.log('✅ Usando ANTHROPIC_API_KEY (fallback)')
}

console.log(`✅ API Key encontrada`)
console.log(`   Longitud: ${rawKey.length} caracteres`)
console.log(`   Primeros 20 caracteres: ${rawKey.substring(0, 20)}...`)
console.log(`   Últimos 10 caracteres: ...${rawKey.substring(rawKey.length - 10)}`)

// Limpiar la key
let cleanedKey = rawKey.trim()
if ((cleanedKey.startsWith('"') && cleanedKey.endsWith('"')) ||
    (cleanedKey.startsWith("'") && cleanedKey.endsWith("'"))) {
  cleanedKey = cleanedKey.slice(1, -1).trim()
}

console.log(`\n📋 Análisis de la Key Limpia:`)
console.log(`   - Longitud: ${cleanedKey.length} caracteres`)
console.log(`   - Empieza con sk-ant-: ${cleanedKey.startsWith('sk-ant-') ? '✅ SÍ' : '❌ NO'}`)
console.log(`   - Tiene espacios: ${cleanedKey.includes(' ') ? '⚠️  SÍ' : '✅ NO'}`)
console.log(`   - Tiene comillas: ${cleanedKey.includes('"') || cleanedKey.includes("'") ? '⚠️  SÍ' : '✅ NO'}`)
console.log(`   - Primeros 20 caracteres: ${cleanedKey.substring(0, 20)}...`)
console.log(`   - Últimos 10 caracteres: ...${cleanedKey.substring(cleanedKey.length - 10)}`)

if (!cleanedKey.startsWith('sk-ant-')) {
  console.log('\n❌ ERROR: La API key no tiene el formato correcto')
  console.log('   Debe empezar con: sk-ant-')
  process.exit(1)
}

// Probar con Anthropic
async function testKey() {
  console.log('\n🧪 Probando la API key con Anthropic...\n')

  try {
    const client = new Anthropic({
      apiKey: cleanedKey,
      timeout: 15000,
    })

    console.log('📤 Enviando request de prueba...')
    
    const response = await client.messages.create({
    model: 'claude-sonnet-4-5-20250929', // Claude Sonnet 4.5 (latest version)
    max_tokens: 10,
    messages: [
      {
        role: 'user',
        content: 'Say "OK"',
      },
    ],
  })

    console.log('✅ ¡ÉXITO! La API key funciona correctamente')
    console.log(`   Respuesta: ${response.content[0]?.type === 'text' ? response.content[0].text : 'OK'}`)
    console.log(`   Tokens usados: ${response.usage?.input_tokens || 'N/A'} input, ${response.usage?.output_tokens || 'N/A'} output`)
    console.log('\n🎉 Tu API key está configurada correctamente. Puedes generar challenges.\n')
    process.exit(0)
  } catch (error: any) {
  console.log('\n❌ ERROR: La API key NO funciona con Anthropic\n')
  
  if (error instanceof Anthropic.APIError) {
    console.log(`   Status Code: ${error.status}`)
    console.log(`   Error Type: ${error.type || 'unknown'}`)
    console.log(`   Message: ${error.message}`)
    console.log(`   Request ID: ${error.request_id || 'N/A'}\n`)
    
    if (error.status === 401 || error.status === 403) {
      console.log('📝 DIAGNÓSTICO:')
      console.log('   La API key es inválida o fue revocada.\n')
      console.log('🔧 SOLUCIÓN:')
      console.log('   1. Ve a https://console.anthropic.com/settings/keys')
      console.log('   2. Verifica que la key existe y está activa')
      console.log('   3. Si no existe o está revocada, crea una nueva')
      console.log('   4. Copia la key COMPLETA (debe empezar con sk-ant-)')
      console.log('   5. En tu .env, escribe:')
      console.log('      ANTHROPIC_API_KEY="sk-ant-tu-key-completa"')
      console.log('   6. SIN espacios antes del =')
      console.log('   7. Reinicia el servidor: pnpm dev\n')
    } else if (error.status === 429) {
      console.log('📝 DIAGNÓSTICO:')
      console.log('   Rate limit o cuota excedida.\n')
      console.log('🔧 SOLUCIÓN:')
      console.log('   1. Verifica tus créditos: https://console.anthropic.com/settings/billing')
      console.log('   2. Espera unos minutos y vuelve a intentar\n')
    } else {
      console.log('📝 Revisa el error y consulta: https://docs.anthropic.com/claude/reference/errors\n')
    }
  } else {
      console.log(`   Error: ${error.message}`)
      console.log('\n📝 Verifica tu conexión a internet y vuelve a intentar.\n')
    }
    
    process.exit(1)
  }
}

// Ejecutar el test
testKey().catch((error) => {
  console.error('Error inesperado:', error)
  process.exit(1)
})

#!/usr/bin/env tsx
/**
 * Script de Diagnóstico para API Key de Anthropic
 * 
 * Verifica la configuración de la API key y detecta problemas comunes.
 */

import Anthropic from '@anthropic-ai/sdk'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { existsSync } from 'fs'

// Cargar variables de entorno (Next.js priority: .env.local primero)
const envLocalPath = path.join(process.cwd(), '.env.local')
const envPath = path.join(process.cwd(), '.env')

if (existsSync(envLocalPath)) {
  console.log('📁 Cargando .env.local...')
  dotenv.config({ path: envLocalPath })
} else if (existsSync(envPath)) {
  console.log('📁 Cargando .env...')
  dotenv.config({ path: envPath })
} else {
  console.log('⚠️  No se encontró .env.local ni .env, usando variables de entorno del sistema...')
  dotenv.config()
}

const rawKey = process.env.ANTHROPIC_API_KEY

console.log('\n🔍 Diagnóstico de API Key de Anthropic\n')
console.log('=' .repeat(60))

// 1. Verificar si existe
if (!rawKey) {
  console.log('❌ ERROR: ANTHROPIC_API_KEY no encontrada en variables de entorno')
  console.log('\n📝 Solución:')
  console.log('   1. Abre tu archivo .env.local o .env')
  console.log('   2. Agrega: ANTHROPIC_API_KEY="sk-ant-tu-key-aqui"')
  console.log('   3. Reinicia el servidor de desarrollo\n')
  process.exit(1)
}

console.log('✅ API Key encontrada en variables de entorno')
console.log(`   Longitud: ${rawKey.length} caracteres`)

// 2. Verificar formato
const cleanedKey = rawKey.trim().replace(/^["']|["']$/g, '')
const hasQuotes = rawKey.includes('"') || rawKey.includes("'")
const hasWhitespace = rawKey !== rawKey.trim()
const startsWithSkAnt = cleanedKey.startsWith('sk-ant-')

console.log(`\n📋 Análisis de la Key:`)
console.log(`   - Tiene comillas: ${hasQuotes ? '⚠️  SÍ (puede causar problemas)' : '✅ NO'}`)
console.log(`   - Tiene espacios: ${hasWhitespace ? '⚠️  SÍ (puede causar problemas)' : '✅ NO'}`)
console.log(`   - Formato correcto: ${startsWithSkAnt ? '✅ SÍ' : '❌ NO'}`)
console.log(`   - Key limpia: ${cleanedKey.substring(0, 10)}...`)

if (!startsWithSkAnt) {
  console.log('\n❌ ERROR: La API key no tiene el formato correcto')
  console.log('   Debe empezar con: sk-ant-')
  console.log('\n📝 Solución:')
  console.log('   1. Ve a https://console.anthropic.com/settings/keys')
  console.log('   2. Crea una nueva API key')
  console.log('   3. Cópiala completa (debe empezar con sk-ant-)')
  console.log('   4. Pégala en tu .env.local SIN comillas adicionales\n')
  process.exit(1)
}

// 3. Probar la API key con una llamada real
console.log('\n🧪 Probando la API key con Anthropic...')

try {
  const client = new Anthropic({
    apiKey: cleanedKey,
    timeout: 10000,
  })

  // Hacer una llamada pequeña para verificar
  const response = await client.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 10,
    messages: [
      {
        role: 'user',
        content: 'Say "OK"',
      },
    ],
  })

  console.log('✅ API Key VÁLIDA - La conexión con Anthropic funciona correctamente')
  console.log(`   Respuesta de prueba: ${response.content[0]?.type === 'text' ? response.content[0].text : 'OK'}`)
  console.log('\n🎉 Tu configuración está correcta. Puedes generar challenges.\n')
} catch (error: any) {
  console.log('\n❌ ERROR: La API key no funciona con Anthropic')
  
  if (error instanceof Anthropic.APIError) {
    if (error.status === 401 || error.status === 403) {
      console.log(`   Status: ${error.status}`)
      console.log(`   Error: ${error.message}`)
      console.log('\n📝 Posibles causas:')
      console.log('   1. La API key es inválida o fue revocada')
      console.log('   2. La API key tiene espacios o caracteres extra')
      console.log('   3. La API key no está asociada a tu cuenta con créditos')
      console.log('\n🔧 Solución:')
      console.log('   1. Ve a https://console.anthropic.com/settings/keys')
      console.log('   2. Verifica que tienes créditos: https://console.anthropic.com/settings/billing')
      console.log('   3. Crea una nueva API key')
      console.log('   4. Cópiala COMPLETA (sin espacios, sin comillas extra)')
      console.log('   5. En tu .env.local, escribe:')
      console.log('      ANTHROPIC_API_KEY="sk-ant-tu-key-completa"')
      console.log('   6. Reinicia el servidor de desarrollo\n')
    } else if (error.status === 429) {
      console.log(`   Status: ${error.status}`)
      console.log(`   Error: ${error.message}`)
      console.log('\n⚠️  Rate limit alcanzado. Espera unos minutos y vuelve a intentar.\n')
    } else {
      console.log(`   Status: ${error.status}`)
      console.log(`   Error: ${error.message}`)
      console.log('\n📝 Revisa el error y consulta: https://docs.anthropic.com/claude/reference/errors\n')
    }
  } else {
    console.log(`   Error: ${error.message}`)
    console.log('\n📝 Verifica tu conexión a internet y vuelve a intentar.\n')
  }
  
  process.exit(1)
}

# 🚀 Configuración de Anthropic para Generación de Challenges

## ✅ Paso 1: Agregar API Key al archivo `.env`

Abre tu archivo `.env` (o `.env.local` si usas Next.js) y agrega la siguiente línea:

```env
ANTHROPIC_API_KEY="sk-ant-tu-api-key-aqui"
```

**Importante:**
- Reemplaza `sk-ant-tu-api-key-aqui` con tu API key real de Anthropic
- Mantén las comillas dobles alrededor de la API key
- No dejes espacios antes o después del signo `=`

**Ejemplo:**
```env
ANTHROPIC_API_KEY="sk-ant-api03-abc123xyz..."
```

---

## ✅ Paso 2: Verificar la Configuración

El sistema ya está configurado para usar Anthropic como proveedor preferido cuando está disponible. El código automáticamente:

1. **Detecta si Anthropic está configurado** usando `isAnthropicConfigured()`
2. **Usa Anthropic por defecto** si está disponible (modo `'auto'`)
3. **Hace fallback a OpenAI** si Anthropic falla o no está configurado

### Configuración Actual del Sistema

El archivo `lib/services/ai-llm-specialist.ts` ya está configurado para:

```typescript
// En modo 'auto', prefiere Anthropic si está disponible
if (preferred === 'auto') {
  if (isAnthropicConfigured()) {
    return 'anthropic'  // ✅ Usa Anthropic primero
  }
  if (isOpenAIConfigured()) {
    return 'openai'    // Fallback a OpenAI
  }
}
```

---

## ✅ Paso 3: Reiniciar el Servidor de Desarrollo

Después de agregar la API key, **reinicia tu servidor de desarrollo** para que cargue las nuevas variables de entorno:

```bash
# Detén el servidor (Ctrl+C) y luego:
npm run dev
# o
pnpm dev
```

---

## ✅ Paso 4: Verificar que Funciona

Puedes verificar que Anthropic está configurado correctamente de dos formas:

### Opción A: Verificar en el código

El sistema mostrará en los logs qué proveedor está usando cuando generes un challenge.

### Opción B: Usar el script de verificación

Ejecuta el script de verificación (requiere `tsx`):

```bash
npx tsx scripts/verify-anthropic-config.ts
```

---

## 📋 Modelo Configurado

El sistema está configurado para usar:
- **Modelo**: `claude-3-5-sonnet-20241022`
- **Timeout**: 30 segundos
- **Max Retries**: 3 intentos con exponential backoff
- **Max Tokens**: 4000 tokens por respuesta

Esto se puede ajustar en `lib/llm/anthropic-client.ts` si es necesario.

---

## 🔒 Seguridad

- ✅ El archivo `.env` está en `.gitignore` (no se sube al repositorio)
- ✅ La API key solo se usa en el servidor (no se expone al cliente)
- ⚠️ **NUNCA** compartas tu API key públicamente

---

## 🆘 Troubleshooting

### Error: "Anthropic API authentication failed"

**Solución:**
1. Verifica que copiaste la API key completa
2. Asegúrate de que no hay espacios extra
3. Verifica que las comillas están correctas
4. Regenera la API key en [Anthropic Console](https://console.anthropic.com) si es necesario

### Error: "No LLM provider configured"

**Solución:**
- Verifica que agregaste `ANTHROPIC_API_KEY` al archivo `.env`
- Reinicia el servidor después de agregar la variable
- Verifica que el archivo `.env` está en la raíz del proyecto

### El sistema usa OpenAI en lugar de Anthropic

**Solución:**
- Verifica que `ANTHROPIC_API_KEY` está configurado correctamente
- El sistema usa Anthropic por defecto si está disponible
- Si ambos están configurados, Anthropic tiene prioridad

---

## ✅ Checklist

- [ ] API key de Anthropic generada en [console.anthropic.com](https://console.anthropic.com)
- [ ] `ANTHROPIC_API_KEY` agregada al archivo `.env`
- [ ] API key sin espacios extra y con comillas correctas
- [ ] Servidor de desarrollo reiniciado
- [ ] Configuración verificada (opcional: script de verificación)

---

**¡Con esto ya deberías estar listo para generar challenges con Anthropic Claude! 🎉**

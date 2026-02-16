---
name: conversational-ui
description: Crear flujos conversacionales para guiar usuarios a través de la creación de challenges. Usar cuando se necesite implementar UX basada en chat.
---

# Conversational UI

Crea flujos conversacionales que guían a los usuarios a través de la creación de challenges de forma natural y progresiva.

## When to Use

- Durante el flujo de creación de challenges
- Cuando se necesita recopilar parámetros del usuario
- Para coordinar entre research y LLM generation
- Al mostrar progreso durante generación

## Instructions

### Conversational Flow Stages

1. **Greeting Stage**
   - Saludar al usuario
   - Explicar el proceso
   - Solicitar tema del challenge

2. **Topic Collection**
   - Recibir tema del usuario
   - Validar y confirmar
   - Preguntar por enfoque (técnico, troubleshooting, incident response)

3. **Parameter Collection**
   - Audiencia (junior, mid-level, senior)
   - Cantidad de preguntas (5 default, más para premium)
   - Incluir comandos CLI (sí/no)
   - Modo War Room (sí/no)

4. **Confirmation Stage**
   - Mostrar resumen de parámetros
   - Confirmar antes de generar
   - Iniciar generación cuando usuario confirma

5. **Generation Stage**
   - Mostrar progreso en tiempo real
   - Actualizar mensajes de progreso
   - Coordinar con research y LLM agents

6. **Completed Stage**
   - Mostrar challenge generado
   - Ofrecer opciones (crear otro, editar, jugar)

### State Management

```typescript
interface ConversationState {
  sessionId: string
  stage: 'greeting' | 'topic' | 'focus' | 'audience' | 'format' | 'warroom' | 'confirm' | 'generating' | 'completed'
  collected: CollectedParams
  history: Message[]
  progress?: number
  progressMessage?: string
}
```

### Best Practices

- **Progressive Collection**: Recopilar parámetros paso a paso
- **Validation**: Validar cada input antes de avanzar
- **User Feedback**: Confirmar entendimiento antes de proceder
- **Progress Updates**: Mostrar progreso durante generación
- **Error Recovery**: Manejar errores gracefully y permitir corrección

### Dependencies

- **Requires**: `@vulnerability-research` (para obtener datos)
- **Requires**: `@challenge-generation` (para generar challenge)
- **Coordinates**: Ambos agents durante el flujo

### Tools

- LLM API (para respuestas conversacionales)
- Database (ConversationSession model)
- Real-time updates (progress tracking)

### Error Handling

- Validar inputs en cada stage
- Manejar errores de LLM gracefully
- Permitir al usuario corregir información
- Mostrar mensajes de error claros y accionables

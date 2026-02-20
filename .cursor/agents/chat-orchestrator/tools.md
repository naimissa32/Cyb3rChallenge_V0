---
name: tools
model: inherit
description: LLM API para respuestas, estado ConversationSession en BD, progreso en tiempo real; lib/services/chat-orchestrator.ts y app/api/conversation/route.ts.
---

# Chat Orchestrator - Tools

## Primary Tools

- **LLM API**: For conversational responses
- **State Management**: ConversationSession in database
- **Progress Tracking**: Real-time progress updates

## Code Locations

- `lib/services/chat-orchestrator.ts` - Main orchestrator service
- `app/api/conversation/route.ts` - API endpoint
- `types/conversation.ts` - Type definitions

## Database

- `ConversationSession` model - Stores conversation state
- Progress tracking fields

---
name: tools
model: inherit
description: OpenAI y Anthropic APIs, Vercel AI SDK; lib/llm/*, lib/services/ai-llm-specialist.ts, prompt-builder; OPENAI_API_KEY, ANTHROPIC_API_KEY.
---

# AI/LLM Specialist - Tools

## Primary Tools

- **OpenAI API**: GPT-4 Turbo, GPT-4o
- **Anthropic API**: Claude 3.5 Sonnet, Claude Sonnet 4.5
- **Vercel AI SDK**: Unified interface for LLMs
- **Langchain** (optional): For complex chains

## Code Locations

- `lib/llm/openai-client.ts` - OpenAI integration
- `lib/llm/anthropic-client.ts` - Anthropic integration
- `lib/services/ai-llm-specialist.ts` - Main service
- `lib/llm/prompt-builder.ts` - Prompt construction

## Environment Variables

- `OPENAI_API_KEY` - OpenAI API key
- `ANTHROPIC_API_KEY` - Anthropic API key (primary)
- `ANTHROPIC_API_KEY_2` - Anthropic API key (fallback)

## Utilities

- `lib/utils/timeout.ts` - Timeout helpers
- `lib/utils/logger.ts` - Structured logging

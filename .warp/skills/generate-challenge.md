---
name: generate-challenge
description: Build or modify the AI challenge generation pipeline — conversation flow, research, LLM prompting, and response parsing.
---

# Generate Challenge

## Instructions

1. Understand which part of the pipeline is being modified:
   - **Conversation flow** → `lib/services/chat-orchestrator.ts`
   - **Research/data gathering** → `lib/research/research-agent.ts` + source modules
   - **Prompt construction** → `lib/llm/prompt-builder.ts`
   - **LLM API calls** → `lib/llm/anthropic-client.ts` (primary), `lib/llm/openai-client.ts` (fallback)
   - **Response parsing** → `lib/llm/response-parser.ts`
   - **Validation schemas** → `lib/validations/challenge.ts`

2. Follow the pipeline execution order:
   ```
   ConversationSession (chat-orchestrator)
     → collects: topic, focus, audience, format, warRoomMode
     → stages: greeting → topic → focus → audience → format → warroom → confirm → generating → completed
   
   Research (research-agent)
     → parallel queries: NVD, CISA KEV, GitHub Advisories, MITRE ATT&CK, RSS
     → processing agents: vulnerability-extractor → attack-structure-analyzer → resolution-extractor → context-enricher → information-validator
     → ResearchCache with TTL
   
   LLM Generation (ai-llm-specialist)
     → buildChallengePrompt(userParams, researchData)
     → call Anthropic (primary) or OpenAI (fallback)
     → parseChallengeResponse (extract JSON → parse → validate structure → Zod validate)
     → max 3 retry attempts on parse failure
   ```

3. When adding a new research source:
   - Create `lib/research/{source-name}.ts` exporting a `query{SourceName}(query: ResearchQuery)` function
   - Add to the parallel `Promise.allSettled` array in `research-agent.ts`
   - Handle `fulfilled`/`rejected` status in result processing
   - Add appropriate `logger.debug` / `logger.warn` calls with `LogCategory.RESEARCH`

4. When modifying prompt structure:
   - Edit `lib/llm/prompt-builder.ts` sections: `buildSystemPrompt`, `buildContextSection`, `buildUserRequestSection`, `buildInstructionsSection`, `buildExamplesSection`
   - Output format must remain valid JSON matching `ChallengeCreateInput` from `lib/validations/challenge.ts`
   - The response parser expects: `{ title, scenario, questions: [{ type, text, options?, correctAnswer, explanation, sources }], researchSources? }`

5. When modifying response parsing:
   - `response-parser.ts` handles markdown code block stripping, JSON extraction, structure validation, and Zod validation
   - `correctAnswer` is `number` (0-based index) for multiple-choice, `string` for open-ended
   - Options are only required for `multiple-choice` type questions

6. Write tests in `tests/llm/` or `tests/research/` mirroring the module path.

## Key Types

```typescript
// lib/llm/prompt-builder.ts
interface UserParams {
  topic: string; focus?: string; audience?: string;
  questionCount?: number; includeCommands?: boolean; warRoomMode?: boolean;
}

// types/research.ts
interface ValidatedInformation {
  vulnerabilities: VulnerabilityInfo[]; attackStructure?: AttackStructure;
  resolution?: ResolutionInfo; context?: EnrichedContext; sources: string[];
}

// types/conversation.ts
type ConversationStage = 'greeting' | 'topic' | 'focus' | 'audience' | 'format' | 'warroom' | 'confirm' | 'generating' | 'completed' | 'error'
```

## Key Rules

- Anthropic is primary, OpenAI is fallback — never reverse this order
- Always use `measureTime` wrapper from `@/lib/utils/logger` for API calls
- Research queries run in parallel via `Promise.allSettled` — never `Promise.all`
- Cache check happens before any API calls in `performResearch`
- ConversationSession state is persisted to DB via `parseJsonField`/`stringifyJsonField`
- Progress updates go through `updateConversationProgress(sessionId, percent, message)`

## Examples

- "Add a new threat intelligence source to the research pipeline"
- "Modify the prompt to generate more realistic war room scenarios"
- "Fix the JSON parsing when the LLM returns malformed responses"
- "Add a new conversation stage for difficulty selection"

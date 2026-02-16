# Chat Orchestrator - Dependencies

## Required Agents

### @research-agent
- **Why**: Provides vulnerability research data
- **When**: During challenge creation flow
- **Input**: Research query (topic, services)
- **Output**: ValidatedInformation

### @ai-llm-specialist
- **Why**: Generates challenges using LLM
- **When**: After research completes
- **Input**: User params + research data
- **Output**: Complete challenge

## Coordinates

Chat orchestrator coordinates the full flow:
1. User interaction → Chat orchestrator
2. Chat orchestrator → Research agent (get data)
3. Chat orchestrator → AI/LLM specialist (generate challenge)
4. Chat orchestrator → User (show progress and result)

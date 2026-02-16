# Research Agent - Dependencies

## Required Agents

None - Research agent is a primary agent with no dependencies.

## Provides Data To

### @ai-llm-specialist
- **What**: ValidatedInformation with research results
- **When**: After research completes
- **Format**: Structured data with CVEs, techniques, sources

### @chat-orchestrator
- **What**: Research results for challenge generation
- **When**: During challenge creation flow
- **Format**: ValidatedInformation object

## Optional Dependencies

### @database-specialist
- **Why**: Cache research results in database
- **When**: After research completes
- **Interaction**: Research results → Database cache

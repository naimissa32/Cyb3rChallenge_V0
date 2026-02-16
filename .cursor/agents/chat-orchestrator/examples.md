# Chat Orchestrator - Invocation Examples

## Example 1: Implement Conversational Flow

```
@chat-orchestrator Implement conversational challenge creation flow.

Requirements:
- Guide user through topic, focus, audience, format collection
- Validate collected parameters
- Coordinate with @research-agent for vulnerability research
- Coordinate with @ai-llm-specialist for challenge generation
- Show progress updates during generation

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 5
```

## Example 2: Add New Conversation Stage

```
@chat-orchestrator Add new conversation stage for challenge editing.

Requirements:
- New stage: "editing" (after challenge is generated)
- Allow user to request edits via chat
- Coordinate with @ai-llm-specialist for regeneration
- Update conversation state appropriately

Reference: Feature request
```

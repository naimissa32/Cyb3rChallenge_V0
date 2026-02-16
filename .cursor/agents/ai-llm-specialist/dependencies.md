# AI/LLM Specialist - Dependencies

## Required Agents

### @research-agent
- **Why**: Provides vulnerability research data for context
- **When**: Always needed before generating challenges
- **Input**: Research query (topic, services, keywords)
- **Output**: ValidatedInformation with CVEs, techniques, sources

## Coordinated Agents

### @chat-orchestrator
- **Why**: Coordinates user interaction and challenge generation flow
- **When**: During conversational challenge creation
- **Interaction**: Receives user params, triggers research, then generation

### @database-specialist
- **Why**: Saves generated challenges to database
- **When**: After challenge is generated and validated
- **Interaction**: Challenge data → Database save

## Optional Dependencies

### @cybersecurity-engineer
- **Why**: Reviews generated challenges for security accuracy
- **When**: Optional, for quality assurance
- **Interaction**: Generated challenge → Security review

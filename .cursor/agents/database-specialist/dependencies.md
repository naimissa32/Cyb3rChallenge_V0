# Database Specialist - Dependencies

## Required Agents

None - Database specialist is a primary agent.

## Provides Data/Schema To

### All Backend Agents
- **What**: Database schema and data access
- **When**: Always available
- **Format**: Prisma models and queries

## Coordinates With

### @backend-architect
- **Why**: Reviews schema designs
- **When**: Before creating migrations
- **Interaction**: Schema design → Review → Approval

### @websocket-specialist
- **Why**: Real-time updates need efficient data structures
- **When**: Designing game session models
- **Interaction**: Schema design → Real-time optimization

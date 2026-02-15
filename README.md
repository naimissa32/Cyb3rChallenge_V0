# Cyb3rChallenge

**AI-powered personalized cybersecurity challenges based on real, current threats.**

Cyb3rChallenge is a platform that allows organizations to create and play interactive cybersecurity challenges. The platform combines AI-generated content with gamification to make security training engaging and effective.

## 🎯 Project Overview

Cyb3rChallenge fills the gap between traditional security training (static presentations, generic quizzes) and complex platforms (HackTheBox, TryHackMe) by offering:

- **AI-Powered Challenge Generation**: Create personalized challenges through natural language conversation
- **Real-World Scenarios**: Challenges based on current vulnerabilities and real incidents
- **Gamified Learning**: Interactive, competitive experience similar to Kahoot but focused on cybersecurity
- **No Infrastructure Required**: All challenges are knowledge-based, no need for lab environments

## 🏗️ Architecture

### Tech Stack

- **Framework**: Next.js 16+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: React Hooks, Context API
- **Forms**: react-hook-form
- **Validation**: Zod

### Design Philosophy

The project follows **Jony Ive's "Less is More"** minimalist aesthetic:

- Generous whitespace (1-4rem padding/margins)
- Clean typography (Geist + JetBrains Mono)
- Minimal color palette (dark background, green accents)
- Subtle animations (200-400ms transitions)
- No decorative elements - only functional components

## 🤖 Agent System

The project uses a structured agent system for coordinated development. Each agent has specific responsibilities and follows defined rules and guidelines.

### Agent Structure

```
.cursor/
├── rules/              # Agent rules and guidelines
├── agents/             # Agent prompts and documentation
│   ├── frontend-architect/
│   ├── ui-designer/
│   ├── view-builder/
│   ├── gamification-specialist/
       │   ├── integration-specialist/
       │   ├── git-manager/
       │   ├── chat-orchestrator/
       │   ├── backend-architect/
│   ├── database-specialist/
│   ├── ai-llm-specialist/
│   ├── research-agent/
│   └── websocket-specialist/
└── shared/             # Shared documentation
    ├── design-principles.md
    ├── code-standards.md
    └── gamification-guidelines.md
```

### Agents

#### 0. **Project Manager** (`project-manager`) ⭐ NEW - DIRECTOR
- **Role**: Executes development plan, coordinates all agents, tracks progress
- **Responsibilities**: Plan execution, agent coordination, quality control, progress reporting
- **Rules**: `.cursor/rules/project-manager.md`
- **Prompt**: `.cursor/agents/project-manager/prompt.md`
- **Usage**: `@project-manager start development` or `@project-manager execute plan`

#### 1. **Frontend Architect** (`frontend-architect`)
- **Role**: Coordinates frontend development, maintains design consistency
- **Responsibilities**: Architecture decisions, code quality, design system enforcement
- **Rules**: `.cursor/rules/frontend-architect.md`
- **Prompt**: `.cursor/agents/frontend-architect/prompt.md`

#### 2. **UI Designer** (`ui-designer`)
- **Role**: Creates and maintains UI components following minimalist aesthetic
- **Responsibilities**: Component design, visual consistency, accessibility
- **Rules**: `.cursor/rules/ui-designer.md`
- **Prompt**: `.cursor/agents/ui-designer/prompt.md`

#### 3. **View Builder** (`view-builder`)
- **Role**: Constructs complete pages and views
- **Responsibilities**: Page structure, routing, state management
- **Rules**: `.cursor/rules/view-builder.md`
- **Prompt**: `.cursor/agents/view-builder/prompt.md`

#### 4. **Gamification Specialist** (`gamification-specialist`)
- **Role**: Implements game elements and engagement mechanics
- **Responsibilities**: Scoring, leaderboards, progress indicators, feedback
- **Rules**: `.cursor/rules/gamification-specialist.md`
- **Prompt**: `.cursor/agents/gamification-specialist/prompt.md`

#### 5. **Integration Specialist** (`integration-specialist`)
- **Role**: Integrates components and manages data flow
- **Responsibilities**: API integration, state management, component communication
- **Rules**: `.cursor/rules/integration-specialist.md`
- **Prompt**: `.cursor/agents/integration-specialist/prompt.md`

#### 6. **Git Manager** (`git-manager`)
- **Role**: Manages version control, branches, PRs, and commits
- **Responsibilities**: Branch creation, PR management, commit conventions, code review coordination
- **Rules**: `.cursor/rules/git-manager.md`
- **Prompt**: `.cursor/agents/git-manager/prompt.md`

       #### 8. **Backend Architect** (`backend-architect`)
- **Role**: Designs and coordinates backend development
- **Responsibilities**: API architecture, database design, system integration, code quality
- **Rules**: `.cursor/rules/backend-architect.md`
- **Prompt**: `.cursor/agents/backend-architect/prompt.md`

       #### 9. **Database Specialist** (`database-specialist`)
- **Role**: Handles all database-related work
- **Responsibilities**: Schema design, migrations, query optimization, data integrity
- **Rules**: `.cursor/rules/database-specialist.md`
- **Prompt**: `.cursor/agents/database-specialist/prompt.md`

       #### 10. **AI/LLM Integration Specialist** (`ai-llm-specialist`)
- **Role**: Integrates Large Language Models for challenge generation
- **Responsibilities**: LLM integration, prompt engineering, RAG implementation, response parsing
- **Rules**: `.cursor/rules/ai-llm-specialist.md`
- **Prompt**: `.cursor/agents/ai-llm-specialist/prompt.md`

       #### 11. **Research Agent** (`research-agent`)
- **Role**: Gathers current cybersecurity information and vulnerabilities
- **Responsibilities**: CVE research, source integration, data processing, caching
- **Rules**: `.cursor/rules/research-agent.md`
- **Prompt**: `.cursor/agents/research-agent/prompt.md`

       #### 12. **WebSocket Specialist** (`websocket-specialist`)
- **Role**: Implements real-time communication for multiplayer games
- **Responsibilities**: WebSocket server, event management, game synchronization, error handling
- **Rules**: `.cursor/rules/websocket-specialist.md`
- **Prompt**: `.cursor/agents/websocket-specialist/prompt.md`

### Using Agents

When working on the project, reference the appropriate agent's rules and prompts:

1. **For UI Components**: Consult `ui-designer` rules and design system
2. **For Pages**: Consult `view-builder` rules and views checklist
3. **For Game Elements**: Consult `gamification-specialist` rules and guidelines
4. **For Integration**: Consult `integration-specialist` rules and patterns
5. **For Git/PRs**: Consult `git-manager` rules and nomenclature guide
6. **For Backend**: Consult `backend-architect` rules and backend plan
7. **For Database**: Consult `database-specialist` rules
8. **For AI/LLM**: Consult `ai-llm-specialist` and `research-agent` rules
9. **For WebSocket**: Consult `websocket-specialist` rules

## 📁 Project Structure

```
/
├── .cursor/                    # Agent system documentation
│   ├── rules/                 # Agent rules
│   ├── agents/                # Agent prompts and skills
│   └── shared/                # Shared documentation
├── app/                       # Next.js App Router pages
│   ├── create-challenge/      # Challenge creation page
│   ├── challenges/            # Challenge library
│   └── ...
├── components/                # React components
│   ├── challenge/            # Challenge-specific components
│   ├── game/                 # Game components
│   ├── shared/               # Shared components
│   └── ui/                   # shadcn/ui components
├── lib/                      # Utilities and helpers
│   ├── db/                   # Database client
│   └── validations/          # Zod validation schemas
├── types/                    # TypeScript type definitions
├── prisma/                   # Prisma schema and migrations
└── public/                   # Static assets
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (or npm/yarn)

### Installation

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

### Development

The project uses Next.js App Router. Key pages:

- `/` - Landing page
- `/create-challenge` - Create a new challenge with AI
- `/challenges` - View saved challenges
- `/challenges/[id]` - Edit/view challenge details

## 📝 Key Features (MVP)

### Challenge Creation
- AI-powered challenge generation via chat interface
- Real-time preview of generated challenge
- Inline editing of challenge content
- Step-by-step generation progress indicator

### Challenge Management
- Library of saved challenges
- Search and filter challenges
- Edit, share, and delete challenges

### Game Experience (Future)
- Real-time multiplayer gameplay
- War room experience (chat + decision panel)
- Scoring and leaderboards
- Results and review

## 🎨 Design System

### Colors
- **Background**: `oklch(0.09 0 0)` - Dark background
- **Foreground**: `oklch(0.98 0 0)` - Light text
- **Accent**: `oklch(0.65 0.18 35)` - Green accent
- **Border**: `oklch(0.22 0 0)` - Subtle borders

### Typography
- **Body**: Geist (sans-serif)
- **Code/Headings**: JetBrains Mono (monospace)

### Spacing
- Standard scale: 0.5rem, 1rem, 1.5rem, 2rem, 4rem
- Generous padding: 1-4rem for major sections

### Animations
- Duration: 200-400ms
- Easing: `ease-out`
- Subtle scale: 0.95-1.05 for interactions

## 📚 Documentation

- **Design Principles**: `.cursor/shared/design-principles.md`
- **Code Standards**: `.cursor/shared/code-standards.md`
- **Gamification Guidelines**: `.cursor/shared/gamification-guidelines.md`
- **Project Requirements**: `AGENTS.md`

## 🤝 Contributing

When contributing to the project:

1. Follow the design principles (Jony Ive minimalist aesthetic)
2. Adhere to code standards
3. Use appropriate agent rules
4. Maintain consistency with existing components
5. Follow TypeScript strict mode
6. Ensure accessibility (WCAG AA)

## 📄 License

[Add license information]

## 🔗 Links

- [Project Documentation](AGENTS.md)
- [Design Principles](.cursor/shared/design-principles.md)
- [Code Standards](.cursor/shared/code-standards.md)

---

**Built with Next.js, TypeScript, and Tailwind CSS**

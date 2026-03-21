# CyberChallenge — B1 Development Spec for Clauco

## Purpose

This document defines the **B1 implementation scope** for the new CyberChallenge gameplay model.

This version moves CyberChallenge away from:
- quiz / multiple-choice training
- static challenge generation
- dashboard-only UX

And moves it toward:
- **pattern-based cybersecurity simulations**
- **interactive incident gameplay**
- **attack graph visualization**
- **investigation + decisions + consequences**
- **AI-assisted challenge generation with reusable attack patterns**

This document is intended for the development team (**Clauco**) to implement the next iteration in a new branch.

---

# 1. Product Goal

CyberChallenge B1 must feel like:

> an interactive cyber incident simulation platform  
> where the user investigates, understands and contains an attack

It must **not** feel like:
- a quiz
- a course
- a static cyber range
- a normal SaaS dashboard

The player must feel:
- immersion
- urgency
- curiosity
- control
- progression
- cause/effect

Core user feeling:

> “I am operating a live incident.”

---

# 2. B1 Scope

## B1 Objective
Build the **first playable interactive challenge system** with:

1. **Pattern-based challenge creation**
2. **Playable challenge UI**
3. **Dynamic attack graph**
4. **Incident chat**
5. **Artifact investigation**
6. **Terminal-like command interaction**
7. **Action/consequence engine**
8. **Debrief result screen**

## B1 Core Scenario
The first fully playable scenario should be:

### Scenario 1
**AWS IAM Compromise — Lateral Movement**

This scenario is the vertical slice that proves the product.

---

# 3. Functional Requirements

## 3.1 Home / Landing
The landing page must:
- present CyberChallenge as an **AI-powered cybersecurity simulation platform**
- use an **input-first hero**
- allow the user to type a prompt from the home page
- redirect the user to the Create Challenge screen with the typed prompt
- keep the dashboard preview below the fold
- make the input the primary visual action

### Functional requirements
- user can type a challenge request
- user can click “Generate Challenge”
- app redirects to `/create-challenge?prompt=...`

---

## 3.2 Create Challenge with AI
This screen is the generation flow.

### Functional requirements
- accept a challenge brief / user prompt
- show conversational AI assistance
- refine the challenge request
- produce a structured challenge draft
- generate a challenge from **patterns**, not from raw questions
- allow editing/refinement before publishing

### Expected challenge generation model
The generation flow should:
1. understand the user intent
2. identify the closest pattern
3. adapt the pattern to the domain / topic / environment
4. generate:
   - title
   - scenario narrative
   - stages
   - attack graph
   - artifacts
   - available actions
   - scoring logic
   - debrief logic

### For B1
The UI can be simple:
- prompt input
- AI conversation
- generated preview
- save / publish

---

## 3.3 Pattern-Based Challenge Engine
The system must no longer think in terms of “questions”.

The generation engine must think in terms of:

### Pattern
A reusable attack abstraction.

### Stage
A phase of the incident.

### Turn
A unit of interaction containing:
- context
- artifact(s)
- actions
- outcome
- transition

### Functional requirements
- each challenge is based on a pattern
- each pattern defines:
  - stages
  - graph shape
  - possible actions
  - possible consequences
- AI only personalizes / adapts the pattern
- challenge creation must not invent an unstructured flow from scratch every time

---

## 3.4 Playable Challenge UI
The challenge player is the most important screen in the product.

### Functional requirements
The challenge player must include:

#### Top Bar
- challenge title
- stage
- timer
- threat level
- blast radius
- score

#### Left Panel — Incident Chat
- show messages from:
  - Security Lead
  - IAM Team
  - Cloud Ops
  - Threat Intel
- update messages dynamically during gameplay
- allow messages to reflect consequences or hints

#### Center Panel — Attack Graph
- render interactive attack graph
- reveal graph nodes progressively
- update graph state when actions occur
- support node inspection
- support highlighting attack paths

#### Right Panel — Action Panel
- current objective
- list of available actions
- action states:
  - available
  - recommended
  - locked
  - executed

#### Bottom Workspace
Must include tabs:
- Logs
- Policies
- Terminal
- Timeline

---

## 3.5 Attack Graph
The attack graph is one of the differentiators of the product.

### Functional requirements
- show nodes and relationships
- reveal unknown nodes progressively
- change node states in real time
- change edge states in real time
- support click interaction to inspect nodes
- support path tracing

### Node types
- attacker
- identity / IAM user / IAM role
- compute / EC2
- app role
- data / S3
- future: Lambda, RDS, K8s, AI assistant, DB

### Node states
- unknown
- discovered
- suspicious
- compromised
- contained
- safe

### Edge types
- assume role
- privilege escalation
- API call
- lateral movement
- trust exploit

### Important requirement
**The graph must react to decisions.**  
Without this, the product becomes a dashboard.

---

## 3.6 Logs / Artifacts Investigation
The player must investigate.

### Functional requirements
- show realistic CloudTrail-like logs
- allow log inspection
- allow artifact inspection
- allow policy inspection
- allow timeline browsing
- allow graph correlation from artifacts

### Artifact types for B1
- CloudTrail snippet
- IAM trust policy
- timeline of events
- simple terminal output
- role metadata

---

## 3.7 Terminal Interaction
The terminal is important for immersion, but B1 must keep it controlled.

### Functional requirements
- support a simulated command interface
- support an internal command DSL
- optionally support AWS-like command aliases
- validate by intention, not strict shell execution
- return structured mocked outputs
- integrate outputs with the graph and state engine

### Example commands
- `show cloudtrail`
- `inspect identity iam-service-account`
- `inspect node ec2-instance`
- `trace attack-path`
- `review trust-policy app-server-role`
- `show blast-radius`
- `restrict trust-policy app-server-role`
- `disable access-key AKIA-EXAMPLE`
- `revoke session iam-service-account`
- `isolate node ec2-instance`
- `status`
- `current objective`

### Important
The terminal must not be fake decoration.  
Commands must produce:
- output
- state changes
- graph updates
- new chat messages
- unlocking of new actions

---

## 3.8 Action / Consequence Engine
This is the gameplay engine.

### Functional requirements
- every action triggers effects
- effects must be applied to:
  - graph
  - chat
  - logs/timeline visibility
  - threat level
  - score
  - unlocked actions
- actions can have trade-offs
- delays can trigger attacker progression

### Examples of trade-offs
- disable access key:
  - good for containment
  - bad for preserving evidence
- wait:
  - more context
  - higher attack progression risk

---

## 3.9 Event Progression
The incident must evolve.

### Functional requirements
- support timed or triggered events
- support attacker progression if user delays
- support notifications during gameplay
- support escalation moments

### Examples
- attacker pivots to EC2
- attacker accesses S3
- threat level increases
- new edge appears in graph

---

## 3.10 Debrief Screen
The final screen must close the learning loop.

### Functional requirements
- show full final attack path
- show what the player did well
- show mistakes
- show score breakdown
- show learning points
- suggest replay / next challenge

---

# 4. Non-Functional Requirements

## 4.1 UX / Feel
- must feel immersive, not administrative
- must feel like a cyber operations console
- must feel fast and responsive
- must avoid clutter
- must maintain strong visual hierarchy

## 4.2 Performance
- attack graph must remain fluid with small-to-medium graphs
- UI updates must feel immediate
- avoid blocking rendering
- terminal outputs must appear fast
- no heavy 3D in B1

## 4.3 Maintainability
- componentized architecture
- state-driven system
- scenario engine reusable across patterns
- patterns reusable and extensible

## 4.4 Scalability
B1 should support future:
- more patterns
- more graph node types
- more stages
- multiplayer
- live events
- AI-generated variations

## 4.5 Accessibility
- keyboard navigation where possible
- sufficient contrast
- readable font sizes
- focus states
- terminal input usable without mouse

## 4.6 Reliability
- simulated challenge progression must not break on unexpected command paths
- if an unsupported command is entered, system must return a guided response
- challenge state must remain consistent

## 4.7 Observability
Need logging for:
- stage entered
- action chosen
- command executed
- graph update
- event triggered
- challenge finished

---

# 5. Technologies / Libraries / Frameworks

## Frontend Core
- **Next.js** (App Router)
- **React**
- **TypeScript**

## UI Layer
- **TailwindCSS**
- **shadcn/ui**

Rationale:
- fast iteration
- reusable components
- modern design system
- compatible with current project direction

## State Management
- **Zustand**

Rationale:
- lightweight
- simple to use
- good for interactive UI state

## Attack Graph
- **React Flow**

Rationale:
- ideal for interactive graph UIs
- supports nodes, edges, click handlers, styling, custom renderers
- fast enough for B1
- much simpler than D3 for product iteration

## Animations
- **Framer Motion**

Rationale:
- controlled micro-interactions
- stage transitions
- notifications
- graph reveals (light use only)

## Terminal / Code-like Viewers
- B1: **custom terminal simulator**
- optional helper: lightweight text/codemirror only if needed later

Recommendation:
- do not bring a heavy terminal framework yet
- simulate terminal output with controlled commands

## Timeline / Logs
- custom implementation
- optional lightweight JSON renderer for debug / internal tooling only

## Backend / API
- keep existing Next.js backend or current project structure
- create scenario service layer
- create action resolver layer
- create challenge session state service

## Data / Persistence
Use current project DB if already defined. Suggested entities:
- patterns
- challenges
- challenge_sessions
- stages
- graph_snapshots
- challenge_results

---

# 6. Domain Model / Architectural Concepts

## 6.1 Pattern
A reusable abstract attack structure.

### Example:
`iam_lateral_movement`

Contains:
- stages
- nodes
- edges
- learning goals
- possible actions
- possible outcomes

## 6.2 Scenario
A personalized instance of a pattern.

Contains:
- challenge title
- narrative
- stage objectives
- specific artifact content
- graph state
- available commands
- scoring config

## 6.3 Challenge Session
Runtime state of a played challenge.

Contains:
- current stage
- score
- timer
- threat level
- graph state
- visible artifacts
- executed actions
- pending events

---

# 7. B1 First Scenario Specification

## Scenario Name
**AWS IAM Compromise — Lateral Movement**

## Objective
User must:
- identify a compromised identity
- discover attacker movement
- detect privilege escalation
- contain access before the attacker reaches S3
- preserve evidence as much as possible

## Initial Nodes
- attacker
- iam-service-account
- ec2-instance
- app-server-role
- s3-bucket

## Initial Visibility
Visible:
- attacker
- iam-service-account

Hidden:
- ec2-instance
- app-server-role
- s3-bucket

## Initial Chat
- Security Lead: suspicious API activity detected
- IAM Team: request pattern abnormal
- Cloud Ops: AssumeRole sequence from unusual IP

## Stages
1. Alert
2. Compute Pivot Discovery
3. Privilege Escalation
4. Blast Radius
5. Containment
6. Debrief

---

# 8. B1 Commands / DSL

## Supported commands for B1
- `show cloudtrail`
- `inspect identity iam-service-account`
- `inspect node ec2-instance`
- `trace attack-path`
- `review trust-policy app-server-role`
- `show privilege-chain`
- `inspect node s3-bucket`
- `show blast-radius`
- `restrict trust-policy app-server-role`
- `disable access-key AKIA-EXAMPLE`
- `revoke session iam-service-account`
- `isolate node ec2-instance`
- `status`
- `current objective`

## Rules
- not free shell
- command parser is controlled
- return guided fallback on invalid commands
- command execution must alter challenge state when appropriate

---

# 9. UX/UI Requirements for Challenge Player

## Layout
Use a 3-zone + workspace structure:

### Top Bar
Compact, tactical, always visible.

### Left
Incident chat.

### Center
Attack graph.

### Right
Objective + actions.

### Bottom
Tabs:
- Logs
- Policies
- Terminal
- Timeline

## Visual style
- dark cyber aesthetic
- strong contrast
- green as stable/brand/action
- amber/red for risk and threat
- cyan/blue for discovered nodes or neutral infra states

## Design principle
The UI must feel like:
- SOC
- war room
- hacker operations console

It must not feel like:
- business dashboard
- quiz app
- SaaS CRUD interface

---

# 10. Suggested Implementation Plan (for Clauco)

## Phase 1 — UI Shell
Build:
- main layout
- top bar
- left chat panel
- center graph container
- right action panel
- bottom workspace tabs

No deep logic yet.

## Phase 2 — Attack Graph
Implement React Flow graph:
- custom node styles
- edge styles
- node states
- reveal/contain transitions
- node click → inspector

## Phase 3 — Incident Chat
Implement:
- role-based messages
- updates from state
- message reveal animation
- contextual linking to artifacts

## Phase 4 — Workspace
Implement:
- Logs tab
- Policies tab
- Terminal tab
- Timeline tab

## Phase 5 — Terminal Simulator
Implement:
- command parser
- command registry
- simulated outputs
- integration with stage engine

## Phase 6 — Challenge Engine
Implement:
- stage machine
- action resolver
- effects application
- event queue
- score / threat level updates

## Phase 7 — Debrief
Implement:
- final graph path
- scoring breakdown
- mistakes and learning points

---

# 11. B1 Boundaries (Important)

## Included
- one fully playable scenario
- one challenge player
- pattern-based thinking internally
- dynamic graph
- interactive logs
- simulated terminal
- consequence-driven gameplay

## Not included in B1
- universal support for all clouds / domains
- multiplayer
- live collaborative sessions
- heavy AI runtime graph generation
- 3D
- fully freeform command execution
- dozens of scenarios

---

# 12. Final Product Principle

CyberChallenge B1 should prove this:

> This is not a quiz.  
> This is an interactive cyber incident simulation system.

If the user finishes the scenario and feels:
- “I discovered something”
- “I changed the system”
- “I saw the attacker move”
- “My actions mattered”

then B1 succeeded.

---

# 13. Instruction for Clauco

The team must optimize for:
1. **game feel**
2. **clarity**
3. **graph reactivity**
4. **state-driven progression**
5. **strong UX hierarchy**

Do **not** optimize first for:
- perfect breadth
- supporting every attack type
- overly complex generation
- enterprise analytics

B1 is about proving:
> immersive simulated cybersecurity gameplay

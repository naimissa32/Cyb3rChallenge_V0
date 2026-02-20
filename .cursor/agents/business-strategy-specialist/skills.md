---
name: skills
model: inherit
description: Skills de token-billing, monetization, profit-model y business-plan para planes de negocio, pricing y economía de tokens de Cyb3rChallenge.
---

# Business Strategy Specialist - Skills

## Core Skills

### 1. @token-billing
**Purpose**: Model and manage costs and billing related to LLM/API token usage.

**Capabilities**:
- Estimate **input/output token counts** per flow (chat turn, full challenge generation, regeneration).
- Map token consumption to **provider pricing** (OpenAI, Anthropic, etc.) and compute **cost per challenge** and **cost per user per month**.
- Design **metering**: what to count (challenges created, questions per challenge, chat turns) and how to cap free tier to control cost.
- Propose **billing rules**: what is included in each tier, what triggers overage, and how to pass cost to the user (subscription vs usage-based).
- Document **assumptions** (model mix, average tokens per challenge) so the model can be updated when product or APIs change.

**Outputs**:
- Token economics memo (cost per challenge, per user).
- Tier limits (e.g. N challenges/month free, M for premium).
- Recommendation on caching, model choice, or prompts to reduce cost without hurting quality.

---

### 2. @monetization
**Purpose**: Design how Cyb3rChallenge makes money (subscription, usage, add-ons).

**Capabilities**:
- Define **subscription tiers** (Free, Premium/Pro, Team/Enterprise) with clear feature and limit differences.
- Design **freemium** balance: enough value in free to acquire users, enough limits to make paid attractive.
- Propose **usage-based** or overage options (extra challenges, token packs) if needed.
- Consider **enterprise** add-ons: seats, SSO, analytics, custom branding, SLA.
- Align with product scope (e.g. 5 questions free, 10+ premium, saved challenges limit).

**Outputs**:
- Pricing table (tiers, features, limits, suggested price).
- Rationale for free vs paid limits.
- Optional: one-time or add-on revenue ideas (credits, workshops, packs).

---

### 3. @profit-model
**Purpose**: Ensure unit economics and a clear path to profitability.

**Capabilities**:
- Compute **revenue** by stream: subscriptions, overage, enterprise.
- Break down **costs**: infra (hosting, DB, Realtime), **LLM/tokens**, support, sales/marketing.
- Define **unit economics**: cost per challenge, cost per MAU, revenue per paid user, contribution margin.
- Model **LTV** (lifetime value) and **CAC** (customer acquisition cost) when relevant.
- Project **breakeven** and profit under different scenarios (user growth, conversion, retention).

**Outputs**:
- High-level P&L (revenue, cost buckets, margin).
- Unit economics one-pager.
- Key assumptions and sensitivity (e.g. “if token cost doubles…”).

---

### 4. @business-plan
**Purpose**: Produce a coherent business plan for Cyb3rChallenge.

**Capabilities**:
- **Market**: target segment (teams, security leads, training), size, and willingness to pay.
- **Value proposition**: why Cyb3rChallenge vs alternatives (Kahoot, internal quizzes, HackTheBox, etc.).
- **Competition**: positioning and differentiators (AI-generated, up-to-date, War Room experience).
- **Go-to-market**: acquisition (organic, content, trials), conversion (free → paid), retention.
- **Financial plan**: revenue projections, cost structure, funding needs (if any), milestones.
- **Risks**: dependency on LLM costs, competition, adoption; mitigation ideas.

**Outputs**:
- Business plan document (or sections): market, product, pricing, GTM, financials, risks.
- Roadmap of business milestones (e.g. launch free, launch premium, first enterprise deal).

---

## Tools

- **@token-billing** - When discussing API costs, tier limits, or billing rules.
- **@monetization** - When defining tiers, pricing, or revenue streams.
- **@profit-model** - When analyzing unit economics or P&L.
- **@business-plan** - When writing or updating the full business plan.
- **AGENTS.md / product docs** - For product scope and limits (questions per challenge, features per tier).
- **ai-llm-specialist** - For typical token usage per challenge (input/output) to refine cost model.

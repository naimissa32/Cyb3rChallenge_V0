# CyberChallenge – Pattern-Based Simulation Architecture

## Core Insight

CyberChallenge is not a quiz platform.

It is a:
**Pattern → Simulation Engine**

Instead of recreating real breaches:
- We abstract attack techniques
- Convert them into reusable patterns
- Generate playable simulations

---

## Product Philosophy

❌ Do NOT model:
- Specific company breaches

✅ DO model:
- Reusable attack patterns

Example:
- Session hijack + privilege escalation
- SQL Injection → data access → pivot
- Prompt injection → tool abuse

---

## System Architecture

### 1. Pattern Library

Each pattern represents a reusable attack structure.

#### Example Categories

**IAM / Identity**
- Credential leakage
- AssumeRole abuse
- Trust policy misconfiguration

**AppSec**
- SQL Injection
- IDOR
- Broken auth

**Cloud**
- S3 exposure
- SSRF → metadata → credentials

**AI Security**
- Prompt injection
- Data exfiltration
- Tool abuse

---

### 2. Pattern Structure

Each pattern should follow a strict schema:

```yaml
pattern: iam_lateral_movement

stages:
  - initial_access
  - pivot
  - escalation
  - impact
  - containment

nodes:
  - identity
  - compute
  - role
  - data

edges:
  - assume_role
  - api_call
  - trust_relation

learning_goals:
  - detect abnormal role usage
  - understand trust policies
  - contain privilege escalation
```

---

### 3. AI Role

The AI does NOT generate everything.

It only:
- Adds narrative
- Generates logs
- Creates variations
- Personalizes names
- Adjusts difficulty

---

### 4. Simulation Engine

The engine handles:
- state progression
- stage transitions
- graph updates
- event triggers
- scoring

---

### 5. Gameplay Loop

Alert → Investigation → Discovery → Containment → Debrief

---

### 6. Attack Graph

Graph represents:
- identities
- resources
- permissions
- attack paths

Node states:
- unknown
- suspicious
- compromised
- contained
- safe

---

### 7. Terminal DSL

Commands:

```
inspect identity <x>
inspect node <x>
show cloudtrail
trace attack-path
review trust-policy <x>
show blast-radius
restrict trust-policy <x>
disable access-key <x>
revoke session <x>
isolate node <x>
```

---

### 8. Benefits

- Reusable patterns
- Scalable system
- Consistent quality
- High replayability

---

### 9. MVP Strategy

Start with 3–5 patterns:
- AWS IAM attack
- SQL Injection
- Prompt Injection

Build:
- One strong playable scenario per pattern

---

### 10. Positioning

CyberChallenge is:

**“An interactive cybersecurity simulation platform based on real attack patterns.”**

---

## Final Principle

Do not build a content generator.

Build a:
**Simulation Engine powered by patterns.**

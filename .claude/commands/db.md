---
name: db
description: Database management helper for Cyb3rChallenge (Prisma + Supabase PostgreSQL).
---

Database management helper for Cyb3rChallenge (Prisma + Supabase PostgreSQL).

Action requested: $ARGUMENTS

Based on the arguments, perform the appropriate database operation:

**If "generate" or "gen":**
```bash
npx prisma generate
```
Regenerates the Prisma client after schema changes.

**If "migrate <name>" or "migration <name>":**
```bash
npx prisma migrate dev --name <name>
```
Creates and applies a new migration. Migration name should follow: `verb_entity_description` (e.g., `add_challenge_tags`, `create_player_achievements`).

**If "studio":**
```bash
npx prisma studio
```
Opens Prisma Studio database browser at http://localhost:5555.

**If "status":**
```bash
npx prisma migrate status
```
Shows which migrations have been applied.

**If "reset" (DANGEROUS — ask for confirmation first):**
```bash
npx prisma migrate reset
```
⚠️ This drops all data. Only for local development. Confirm with user before running.

**If "validate":**
```bash
npx prisma validate
```
Validates the schema.prisma file for syntax errors.

**If "format":**
```bash
npx prisma format
```
Formats schema.prisma.

**If no arguments or "help":**
Show this menu and the current schema summary:
- Challenge, Question, Option, GameSession, Player, Response
- Database: PostgreSQL via Supabase
- ORM: Prisma (singleton at @/lib/db/client)

After any operation, show the command output and report success or failure.

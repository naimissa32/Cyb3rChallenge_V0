---
name: tools
model: inherit
description: Prisma ORM, Supabase PostgreSQL, Prisma Migrate, Prisma Studio; prisma/schema.prisma, lib/db/client.ts; DATABASE_URL.
---

# Database Specialist - Tools

## Primary Tools

- **Prisma**: ORM for database access
- **Supabase PostgreSQL**: Database provider
- **Prisma Migrate**: Migration tool
- **Prisma Studio**: Database GUI

## Code Locations

- `prisma/schema.prisma` - Database schema
- `lib/db/client.ts` - Prisma client instance
- `lib/db/helpers.ts` - Database helper functions

## Commands

```bash
# Generate Prisma client
npx prisma generate

# Create migration
npx prisma migrate dev --name migration_name

# Apply migrations
npx prisma migrate deploy

# Open Prisma Studio
npx prisma studio
```

## Environment Variables

- `DATABASE_URL` - Supabase PostgreSQL connection string

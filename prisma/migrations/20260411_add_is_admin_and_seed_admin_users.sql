-- Migration: add isAdmin to user_subscriptions + seed admin users
-- Follows Supabase Postgres best practices: idempotent DDL + atomic UPSERT

-- 1. Add isAdmin column (idempotent)
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'user_subscriptions'
      and column_name = 'isAdmin'
  ) then
    alter table user_subscriptions
    add column "isAdmin" boolean not null default false;
  end if;
end $$;

-- 2. Seed admin users (atomic UPSERT — no race conditions)
insert into user_subscriptions (id, "userId", tier, status, "isAdmin", "freeGenerationsUsed", "createdAt", "updatedAt")
values
  -- naimissa32@gmail.com
  (
    gen_random_uuid()::text,
    'bac86a72-142f-421b-bde4-80de95b41ad6',
    'team', 'active', true, 0, now(), now()
  ),
  -- naimissa32@hotmail.com (already has a record — will update)
  (
    gen_random_uuid()::text,
    'c554d27e-bfde-43fc-bad1-d5da9ab8a985',
    'team', 'active', true, 0, now(), now()
  )
on conflict ("userId")
do update set
  tier        = 'team',
  status      = 'active',
  "isAdmin"   = true,
  "updatedAt" = now();

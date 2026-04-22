/**
 * One-off script: mark test users as admin with team tier.
 * Run: npx tsx scripts/set-admins.ts
 */
import "dotenv/config"
import { prisma } from "@/lib/db/client"

const TARGET_EMAILS = ["naimissa32@gmail.com", "naimissa32@hotmail.com"]

async function main(): Promise<void> {
  // Lookup auth user IDs by email (Supabase stores users in auth.users)
  const users = await prisma.$queryRaw<{ id: string; email: string }[]>`
    SELECT id, email FROM auth.users WHERE email = ANY(${TARGET_EMAILS})
  `

  console.log(`Found ${users.length}/${TARGET_EMAILS.length} auth users`)

  for (const user of users) {
    const sub = await prisma.userSubscription.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        tier: "team",
        status: "active",
        isAdmin: true,
        teamSeats: 10,
        freeGenerationsUsed: 0,
      },
      update: {
        tier: "team",
        status: "active",
        isAdmin: true,
        teamSeats: 10,
      },
    })
    console.log(`✓  ${user.email}  →  tier=${sub.tier}  isAdmin=${sub.isAdmin}  teamSeats=${sub.teamSeats}`)
  }

  const missing = TARGET_EMAILS.filter(
    (e) => !users.find((u) => u.email === e)
  )
  if (missing.length > 0) {
    console.warn("⚠  Not found in auth.users (not signed up yet):", missing)
  }
}

main()
  .catch((err) => { console.error(err); process.exit(1) })
  .finally(() => (prisma as unknown as { $disconnect: () => Promise<void> }).$disconnect())

/**
 * POST /api/admin/scenarios — Crear challenge curado manualmente
 * GET  /api/admin/scenarios — Listar challenges curados
 *
 * Requiere: usuario autenticado con isAdmin = true
 * Valida: scenarioFormSchema (12 secciones)
 * Persiste: SimulationScenario con status="curated"
 */

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import { scenarioFormSchema } from "@/lib/simulation/scenario-form-schema"
import { scenarioFormToScenario } from "@/lib/simulation/scenario-form-to-scenario"
import { createClient } from "@/lib/supabase/server"

// ─── Auth helpers ─────────────────────────────────────────────────────────────

async function getAuthenticatedAdminId(): Promise<string | null> {
  try {
    const supabase = await createClient()
    if (!supabase) return null
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user?.id) return null

    const sub = await prisma.userSubscription.findUnique({
      where: { userId: user.id },
      select: { isAdmin: true },
    })
    if (!sub?.isAdmin) return null

    return user.id
  } catch {
    return null
  }
}

// ─── POST — Crear scenario curado ────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const adminId = await getAuthenticatedAdminId()
    if (!adminId) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.FORBIDDEN, "Admin access required"),
        { status: 403 }
      )
    }

    const body = await request.json()
    const parsed = scenarioFormSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid scenario form data",
          parsed.error.flatten()
        ),
        { status: 400 }
      )
    }

    const formData = parsed.data

    // Transformar al tipo Scenario y aplicar normalizaciones
    const scenario = scenarioFormToScenario(formData)

    // Detectar si ya existe un scenario con el mismo slug
    const existing = await prisma.simulationScenario.findUnique({
      where: { slug: scenario.id },
      select: { id: true },
    })

    if (existing) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          `Ya existe un scenario con el slug "${scenario.id}". Cambiá el título o re-generá.`
        ),
        { status: 409 }
      )
    }

    // Persistir
    const saved = await prisma.simulationScenario.create({
      data: {
        slug: scenario.id,
        title: scenario.title,
        subtitle: scenario.subtitle,
        narrative: scenario.narrative,
        difficulty: scenario.difficulty,
        category: scenario.category,
        role: formData.identity.targetRole ?? null,
        sector: formData.identity.tags.join(",") || null,
        data: JSON.stringify(scenario),
        creatorId: adminId,
        status: "curated",
        isCatalog: formData.identity.isCatalog,
        tags: formData.identity.tags,
        relevantRoles: formData.identity.targetRole
          ? [formData.identity.targetRole]
          : [],
        relevantStacks: formData.identity.tags,
      },
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        category: true,
        status: true,
        isCatalog: true,
        createdAt: true,
      },
    })

    console.info("[POST /api/admin/scenarios] Curated scenario created", {
      id: saved.id,
      slug: saved.slug,
      title: saved.title,
    })

    return NextResponse.json(
      createSuccessResponse(saved, "Scenario curated and saved"),
      { status: 201 }
    )
  } catch (error) {
    console.error("[POST /api/admin/scenarios]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to save scenario"),
      { status: 500 }
    )
  }
}

// ─── GET — Listar scenarios curados ──────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const adminId = await getAuthenticatedAdminId()
    if (!adminId) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.FORBIDDEN, "Admin access required"),
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "20")))
    const difficulty = searchParams.get("difficulty") ?? undefined
    const category = searchParams.get("category") ?? undefined
    const isCatalog = searchParams.get("isCatalog")

    const scenarios = await prisma.simulationScenario.findMany({
      where: {
        status: { in: ["curated", "catalog"] },
        ...(difficulty ? { difficulty } : {}),
        ...(category ? { category } : {}),
        ...(isCatalog !== null ? { isCatalog: isCatalog === "true" } : {}),
      },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        difficulty: true,
        category: true,
        role: true,
        status: true,
        isCatalog: true,
        playCount: true,
        avgScore: true,
        tags: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    })

    const total = await prisma.simulationScenario.count({
      where: {
        status: { in: ["curated", "catalog"] },
        ...(difficulty ? { difficulty } : {}),
        ...(category ? { category } : {}),
        ...(isCatalog !== null ? { isCatalog: isCatalog === "true" } : {}),
      },
    })

    return NextResponse.json(
      createSuccessResponse({
        scenarios,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      })
    )
  } catch (error) {
    console.error("[GET /api/admin/scenarios]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch scenarios"),
      { status: 500 }
    )
  }
}

/**
 * GET /api/catalog/[slug]
 *
 * Returns the full scenario data for a catalog challenge by slug.
 * Used by the brief page to load scenarios when the Zustand store is empty.
 */

import { NextResponse } from "next/server"
import { prisma } from "@/lib/db/client"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    const { slug } = await params

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.VALIDATION_ERROR, "Slug is required"),
        { status: 400 }
      )
    }

    const scenario = await prisma.simulationScenario.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        data: true,
        isCatalog: true,
        status: true,
      },
    })

    if (!scenario) {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.NOT_FOUND, "Scenario not found"),
        { status: 404 }
      )
    }

    // Only allow access to catalog or curated scenarios
    if (!scenario.isCatalog && scenario.status !== "curated") {
      return NextResponse.json(
        createErrorResponse(ApiErrorCode.FORBIDDEN, "Scenario not available"),
        { status: 403 }
      )
    }

    // Parse the stored JSON data
    const scenarioData: unknown = JSON.parse(scenario.data)

    return NextResponse.json(
      createSuccessResponse({ scenario: scenarioData })
    )
  } catch (error) {
    console.error("[GET /api/catalog/[slug]]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Failed to fetch scenario"),
      { status: 500 }
    )
  }
}

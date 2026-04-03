import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { fetchNews } from "@/lib/news/news-fetcher"
import { createSuccessResponse, createErrorResponse, ApiErrorCode } from "@/types/api"
import type { ApiResponse } from "@/types/api"
import type { NewsFeedResponse } from "@/types/news"

const categorySchema = z
  .enum(["All", "Ransomware", "Phishing", "Cloud", "APT", "Zero-Day", "Data Breach", "Malware"])
  .default("All")

export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<NewsFeedResponse>>> {
  try {
    const { searchParams } = request.nextUrl
    const rawCategory = searchParams.get("category") ?? "All"

    const result = categorySchema.safeParse(rawCategory)
    if (!result.success) {
      return NextResponse.json(
        createErrorResponse(
          ApiErrorCode.VALIDATION_ERROR,
          "Invalid category",
          result.error.flatten()
        ),
        { status: 400 }
      )
    }

    const category = result.data
    const { items, cached } = await fetchNews(category)

    const data: NewsFeedResponse = {
      items,
      category,
      fetchedAt: new Date().toISOString(),
      cached,
    }

    return NextResponse.json(createSuccessResponse(data), { status: 200 })
  } catch (error) {
    console.error("[GET /api/news]", error)
    return NextResponse.json(
      createErrorResponse(ApiErrorCode.INTERNAL_ERROR, "Internal server error"),
      { status: 500 }
    )
  }
}

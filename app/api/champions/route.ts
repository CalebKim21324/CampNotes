import { NextResponse } from "next/server"
import { getLatestVersion, fetchChampionData } from "@/lib/riot-api"

export async function GET(request: Request) {
  try {
    // Get the latest version
    const version = await getLatestVersion()

    // Get the champion ID from the query parameters
    const { searchParams } = new URL(request.url)
    const championId = searchParams.get("id")

    if (!championId) {
      return NextResponse.json({ error: "Champion ID is required" }, { status: 400 })
    }

    // Fetch champion data
    const championData = await fetchChampionData(championId, version)

    if (!championData) {
      return NextResponse.json(
        {
          error: "Champion not found",
          fallback: {
            version,
            champion: {
              id: championId,
              name: championId,
              title: "Champion data unavailable",
              // Add other fallback properties as needed
            },
          },
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      version,
      champion: championData,
    })
  } catch (error) {
    console.error("Error in champion API route:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch champion data",
        message: error instanceof Error ? error.message : "Unknown error",
        fallback: {
          version: "15.10.1",
          champion: null,
        },
      },
      { status: 500 },
    )
  }
}

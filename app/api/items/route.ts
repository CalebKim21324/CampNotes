import { NextResponse } from "next/server"
import { getLatestVersion, fetchItemData } from "@/lib/riot-api"

export async function GET() {
  try {
    // Get the latest version
    const version = await getLatestVersion()

    // Fetch item data
    const itemData = await fetchItemData(version)

    if (!itemData) {
      return NextResponse.json(
        {
          error: "Items not found",
          fallback: {
            version: "15.10.1",
            items: {},
          },
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      version,
      items: itemData,
    })
  } catch (error) {
    console.error("Error in items API route:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch item data",
        message: error instanceof Error ? error.message : "Unknown error",
        fallback: {
          version: "15.10.1",
          items: {},
        },
      },
      { status: 500 },
    )
  }
}

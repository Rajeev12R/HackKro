import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador, computeAmbassadorLevel } from "@/lib/ambassador-auth"
import { PointsLedger } from "@/models/points-ledger"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApprovedAmbassador(req)
    if ("errorStatus" in auth) {
      return NextResponse.json(
        { success: false, message: auth.errorMessage },
        { status: auth.errorStatus }
      )
    }

    const { ambassador } = auth
    await connectToDatabase()

    const { searchParams } = new URL(req.url)
    const sourceFilter = searchParams.get("source") || "all"

    const allEntries = await PointsLedger.find({ ambassadorId: ambassador._id })
      .sort({ createdAt: -1 })
      .lean()

    let totalPoints = 0
    let referralPoints = 0
    let taskPoints = 0
    let bonusPoints = 0

    allEntries.forEach((entry) => {
      totalPoints += entry.points
      if (entry.sourceType === "referral") referralPoints += entry.points
      else if (entry.sourceType === "task") taskPoints += entry.points
      else bonusPoints += entry.points
    })

    const filteredEntries =
      sourceFilter === "all"
        ? allEntries
        : allEntries.filter((e) => e.sourceType === sourceFilter)

    const levelInfo = computeAmbassadorLevel(totalPoints)

    return NextResponse.json({
      success: true,
      summary: {
        totalPoints,
        referralPoints,
        taskPoints,
        bonusPoints,
        ...levelInfo,
      },
      ledger: filteredEntries.map((e) => ({
        id: e._id,
        sourceType: e.sourceType,
        description: e.description,
        points: e.points,
        awardedBy: e.awardedBy,
        createdAt: e.createdAt,
      })),
    })
  } catch (error: any) {
    console.error("Points ledger error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to load points ledger." },
      { status: 500 }
    )
  }
}

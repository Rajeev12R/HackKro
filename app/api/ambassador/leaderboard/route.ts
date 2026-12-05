import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador, computeAmbassadorLevel } from "@/lib/ambassador-auth"
import { Ambassador } from "@/models/ambassador"
import { PointsLedger } from "@/models/points-ledger"
import { Referral } from "@/models/referral"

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
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)))

    // Fetch all approved ambassadors (never expose email, phone, or passwordHash)
    const approvedAmbassadors = await Ambassador.find({ applicationStatus: "approved" })
      .select("_id name college city createdAt")
      .lean()

    const [pointsAgg, referralsAgg] = await Promise.all([
      PointsLedger.aggregate([
        { $group: { _id: "$ambassadorId", totalPoints: { $sum: "$points" } } },
      ]),
      Referral.aggregate([
        { $match: { status: "verified" } },
        { $group: { _id: "$ambassadorId", verifiedReferrals: { $sum: 1 } } },
      ]),
    ])

    const pointsMap = new Map(pointsAgg.map((p) => [p._id.toString(), p.totalPoints]))
    const referralsMap = new Map(referralsAgg.map((r) => [r._id.toString(), r.verifiedReferrals]))

    // Build full list and sort deterministically:
    // 1) Points descending
    // 2) Verified referrals descending (tie-breaker)
    // 3) Name ascending (deterministic ordering for identical scores)
    const fullStandings = approvedAmbassadors
      .map((a) => {
        const points = pointsMap.get(a._id.toString()) || 0
        const referrals = referralsMap.get(a._id.toString()) || 0
        const { level } = computeAmbassadorLevel(points)
        return {
          id: a._id.toString(),
          name: a.name,
          college: a.college,
          city: a.city || "India",
          points,
          verifiedReferrals: referrals,
          level,
          isCurrentUser: a._id.toString() === ambassador._id.toString(),
        }
      })
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points
        if (b.verifiedReferrals !== a.verifiedReferrals) {
          return b.verifiedReferrals - a.verifiedReferrals
        }
        return a.name.localeCompare(b.name)
      })

    // Assign standard competition rank (1, 2, 2, 4) for ties on points
    let currentRank = 1
    const rankedList = fullStandings.map((entry, idx) => {
      if (idx > 0 && entry.points < fullStandings[idx - 1].points) {
        currentRank = idx + 1
      }
      return {
        rank: currentRank,
        ...entry,
      }
    })

    const currentUserStanding = rankedList.find((r) => r.isCurrentUser) || null

    const total = rankedList.length
    const totalPages = Math.ceil(total / limit) || 1
    const startIdx = (page - 1) * limit
    const paginated = rankedList.slice(startIdx, startIdx + limit)

    return NextResponse.json({
      success: true,
      rankingPeriod: "Season 2026 (All-Time Verified Points)",
      currentUserStanding,
      leaderboard: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    })
  } catch (error: any) {
    console.error("Leaderboard error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to load leaderboard." },
      { status: 500 }
    )
  }
}

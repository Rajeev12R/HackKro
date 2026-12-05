import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador, computeAmbassadorLevel } from "@/lib/ambassador-auth"
import { Ambassador } from "@/models/ambassador"
import { Referral } from "@/models/referral"
import { AmbassadorTask, AmbassadorTaskSubmission } from "@/models/ambassador-task"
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

    // 1. Referrals counts (strictly scoped to this ambassador)
    const [verifiedReferrals, pendingReferrals] = await Promise.all([
      Referral.countDocuments({ ambassadorId: ambassador._id, status: "verified" }),
      Referral.countDocuments({ ambassadorId: ambassador._id, status: "pending" }),
    ])

    // 2. Points from backend PointsLedger
    const pointsAgg = await PointsLedger.aggregate([
      { $match: { ambassadorId: ambassador._id } },
      { $group: { _id: null, totalPoints: { $sum: "$points" } } },
    ])
    const approvedPoints = pointsAgg[0]?.totalPoints || 0
    const levelInfo = computeAmbassadorLevel(approvedPoints)

    // 3. Assigned tasks & completion status
    const activeTasks = await AmbassadorTask.find({
      isActive: true,
      $or: [{ targetScope: "all" }, { assignedTo: ambassador._id }],
    }).lean()

    const taskIds = activeTasks.map((t) => t._id)
    const submissions = await AmbassadorTaskSubmission.find({
      ambassadorId: ambassador._id,
      taskId: { $in: taskIds },
    }).lean()

    const subMap = new Map(submissions.map((s) => [s.taskId.toString(), s]))
    let completedTasks = 0
    let pendingTasks = 0
    let underReviewTasks = 0

    activeTasks.forEach((task) => {
      const sub = subMap.get(task._id.toString())
      if (!sub || sub.status === "rejected") {
        pendingTasks++
      } else if (sub.status === "pending") {
        underReviewTasks++
      } else if (sub.status === "approved") {
        completedTasks++
      }
    })

    // 4. Compute current rank among all approved ambassadors
    const approvedAmbassadors = await Ambassador.find({ applicationStatus: "approved" })
      .select("_id name")
      .lean()

    const allPoints = await PointsLedger.aggregate([
      { $group: { _id: "$ambassadorId", totalPoints: { $sum: "$points" } } },
    ])
    const pointsById = new Map(allPoints.map((p) => [p._id.toString(), p.totalPoints]))

    const sortedScores = approvedAmbassadors
      .map((a) => ({
        id: a._id.toString(),
        points: pointsById.get(a._id.toString()) || 0,
      }))
      .sort((a, b) => b.points - a.points)

    let rank: number | null = null
    if (sortedScores.length > 0) {
      // Standard competition ranking (1224) for ties
      let currentRank = 1
      for (let i = 0; i < sortedScores.length; i++) {
        if (i > 0 && sortedScores[i].points < sortedScores[i - 1].points) {
          currentRank = i + 1
        }
        if (sortedScores[i].id === ambassador._id.toString()) {
          rank = currentRank
          break
        }
      }
    }

    return NextResponse.json({
      success: true,
      overview: {
        verifiedReferrals,
        pendingReferrals,
        totalReferrals: verifiedReferrals + pendingReferrals,
        approvedPoints,
        level: levelInfo.level,
        nextLevel: levelInfo.nextLevel,
        pointsToNext: levelInfo.pointsToNext,
        rank,
        totalAmbassadors: approvedAmbassadors.length,
        assignedTasksCount: activeTasks.length,
        pendingTasksCount: pendingTasks,
        underReviewTasksCount: underReviewTasks,
        completedTasksCount: completedTasks,
      },
    })
  } catch (error: any) {
    console.error("Ambassador overview error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to load dashboard overview." },
      { status: 500 }
    )
  }
}

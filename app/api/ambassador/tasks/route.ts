import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador } from "@/lib/ambassador-auth"
import { AmbassadorTask, AmbassadorTaskSubmission } from "@/models/ambassador-task"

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
    const statusFilter = searchParams.get("status") || "all"

    const tasks = await AmbassadorTask.find({
      isActive: true,
      $or: [{ targetScope: "all" }, { assignedTo: ambassador._id }],
    })
      .sort({ deadline: 1 })
      .lean()

    const taskIds = tasks.map((t) => t._id)
    const submissions = await AmbassadorTaskSubmission.find({
      ambassadorId: ambassador._id,
      taskId: { $in: taskIds },
    }).lean()

    const subMap = new Map(submissions.map((s) => [s.taskId.toString(), s]))

    const tasksWithStatus = tasks.map((task) => {
      const sub = subMap.get(task._id.toString())
      const submissionStatus = sub ? sub.status : "not_submitted"
      const isPastDeadline = new Date(task.deadline) < new Date()

      return {
        id: task._id,
        title: task.title,
        description: task.description,
        instructions: task.instructions,
        category: task.category,
        points: task.points,
        deadline: task.deadline,
        isPastDeadline,
        allowedProofFormats: task.allowedProofFormats,
        maxFileSizeMB: task.maxFileSizeMB,
        submissionStatus,
        submission: sub
          ? {
              id: sub._id,
              proofType: sub.proofType,
              proofUrl: sub.proofUrl,
              fileName: sub.fileName,
              notes: sub.notes,
              status: sub.status,
              reviewerNotes: sub.reviewerNotes,
              pointsAwarded: sub.pointsAwarded,
              submittedAt: sub.submittedAt,
              reviewedAt: sub.reviewedAt,
              resubmissionCount: sub.resubmissionCount,
            }
          : null,
      }
    })

    const filtered =
      statusFilter === "all"
        ? tasksWithStatus
        : tasksWithStatus.filter((t) => t.submissionStatus === statusFilter)

    return NextResponse.json({
      success: true,
      tasks: filtered,
    })
  } catch (error: any) {
    console.error("Fetch ambassador tasks error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to load assigned tasks." },
      { status: 500 }
    )
  }
}

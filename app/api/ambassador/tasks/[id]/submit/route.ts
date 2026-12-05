import { type NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador } from "@/lib/ambassador-auth"
import { AmbassadorTask, AmbassadorTaskSubmission } from "@/models/ambassador-task"

export const dynamic = "force-dynamic"

const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/pdf",
]

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireApprovedAmbassador(req)
    if ("errorStatus" in auth) {
      return NextResponse.json(
        { success: false, message: auth.errorMessage },
        { status: auth.errorStatus }
      )
    }

    const { ambassador } = auth

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID." },
        { status: 400 }
      )
    }

    await connectToDatabase()

    // 1. Verify task exists, is active, and is assigned to this ambassador
    const task = await AmbassadorTask.findOne({
      _id: params.id,
      isActive: true,
      $or: [{ targetScope: "all" }, { assignedTo: ambassador._id }],
    })

    if (!task) {
      return NextResponse.json(
        { success: false, message: "Task not found or not assigned to your account." },
        { status: 404 }
      )
    }

    // 2. Enforce task deadline
    if (new Date(task.deadline) < new Date()) {
      return NextResponse.json(
        { success: false, message: "Submission deadline for this task has passed." },
        { status: 400 }
      )
    }

    const body = await req.json()
    const { proofType, proofUrl, fileName, fileSizeBytes, fileMimeType, notes } = body

    if (!proofType || !["url", "file"].includes(proofType)) {
      return NextResponse.json(
        { success: false, message: "Invalid proof type. Must be 'url' or 'file'." },
        { status: 400 }
      )
    }

    if (!task.allowedProofFormats.includes(proofType)) {
      return NextResponse.json(
        {
          success: false,
          message: `Proof format '${proofType}' is not allowed for this task. Allowed: ${task.allowedProofFormats.join(", ")}`,
        },
        { status: 400 }
      )
    }

    if (!proofUrl || typeof proofUrl !== "string" || !proofUrl.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide a proof URL or file." },
        { status: 400 }
      )
    }

    // 3. Validate format-specific constraints
    if (proofType === "url") {
      if (!/^https?:\/\/.+/i.test(proofUrl.trim())) {
        return NextResponse.json(
          { success: false, message: "Proof URL must be a valid http:// or https:// link." },
          { status: 400 }
        )
      }
    } else if (proofType === "file") {
      const maxBytes = (task.maxFileSizeMB || 5) * 1024 * 1024
      if (fileSizeBytes && Number(fileSizeBytes) > maxBytes) {
        return NextResponse.json(
          {
            success: false,
            message: `File exceeds the maximum allowed size of ${task.maxFileSizeMB || 5} MB.`,
          },
          { status: 400 }
        )
      }
      if (fileMimeType && !ALLOWED_MIME_TYPES.includes(String(fileMimeType).toLowerCase())) {
        return NextResponse.json(
          {
            success: false,
            message: "Unsupported file type. Allowed formats: PNG, JPG, WEBP, PDF.",
          },
          { status: 400 }
        )
      }
    }

    // 4. Check existing submission (prevent modifying already-approved submissions)
    const existing = await AmbassadorTaskSubmission.findOne({
      taskId: task._id,
      ambassadorId: ambassador._id,
    })

    if (existing) {
      if (existing.status === "approved") {
        return NextResponse.json(
          {
            success: false,
            message: "This task has already been approved and cannot be modified.",
          },
          { status: 400 }
        )
      }

      // Allow resubmit for pending or rejected submissions; reset status to pending
      existing.proofType = proofType
      existing.proofUrl = proofUrl.trim()
      existing.fileName = fileName?.trim()
      existing.fileSizeBytes = fileSizeBytes ? Number(fileSizeBytes) : undefined
      existing.fileMimeType = fileMimeType?.trim()
      existing.notes = notes?.trim()
      existing.status = "pending"
      existing.submittedAt = new Date()
      existing.resubmissionCount = (existing.resubmissionCount || 0) + 1
      await existing.save()

      return NextResponse.json({
        success: true,
        message: "Task proof resubmitted successfully and queued for review.",
        submission: existing,
      })
    }

    const submission = await AmbassadorTaskSubmission.create({
      taskId: task._id,
      ambassadorId: ambassador._id,
      proofType,
      proofUrl: proofUrl.trim(),
      fileName: fileName?.trim(),
      fileSizeBytes: fileSizeBytes ? Number(fileSizeBytes) : undefined,
      fileMimeType: fileMimeType?.trim(),
      notes: notes?.trim(),
      status: "pending",
      pointsAwarded: 0,
      submittedAt: new Date(),
      resubmissionCount: 0,
    })

    return NextResponse.json({
      success: true,
      message: "Task proof submitted successfully! Pending supervisor review.",
      submission,
    })
  } catch (error: any) {
    console.error("Task proof submission error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to submit task proof." },
      { status: 500 }
    )
  }
}

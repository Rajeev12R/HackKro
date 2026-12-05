import mongoose, { Schema, type Document, type Model } from "mongoose"

export type ProofFormat = "url" | "file"

export interface IAmbassadorTask extends Document {
  title: string
  description: string
  instructions?: string
  category: "social" | "campus_event" | "outreach" | "content" | "community"
  points: number
  deadline: Date
  allowedProofFormats: ProofFormat[]
  maxFileSizeMB: number
  targetScope: "all" | "specific"
  assignedTo: mongoose.Types.ObjectId[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const AmbassadorTaskSchema = new Schema<IAmbassadorTask>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true },
    category: {
      type: String,
      enum: ["social", "campus_event", "outreach", "content", "community"],
      default: "outreach",
    },
    points: { type: Number, required: true, min: 1 },
    deadline: { type: Date, required: true },
    allowedProofFormats: {
      type: [String],
      enum: ["url", "file"],
      default: ["url", "file"],
    },
    maxFileSizeMB: { type: Number, default: 5 },
    targetScope: {
      type: String,
      enum: ["all", "specific"],
      default: "all",
    },
    assignedTo: [{ type: Schema.Types.ObjectId, ref: "Ambassador" }],
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
  }
)

export const AmbassadorTask: Model<IAmbassadorTask> =
  mongoose.models.AmbassadorTask ||
  mongoose.model<IAmbassadorTask>("AmbassadorTask", AmbassadorTaskSchema)

export type TaskSubmissionStatus = "pending" | "approved" | "rejected"

export interface IAmbassadorTaskSubmission extends Document {
  taskId: mongoose.Types.ObjectId
  ambassadorId: mongoose.Types.ObjectId
  proofType: "url" | "file"
  proofUrl: string
  fileName?: string
  fileSizeBytes?: number
  fileMimeType?: string
  notes?: string
  status: TaskSubmissionStatus
  reviewerNotes?: string
  reviewedBy?: string
  reviewedAt?: Date
  pointsAwarded: number
  submittedAt: Date
  resubmissionCount: number
  createdAt: Date
  updatedAt: Date
}

const AmbassadorTaskSubmissionSchema = new Schema<IAmbassadorTaskSubmission>(
  {
    taskId: {
      type: Schema.Types.ObjectId,
      ref: "AmbassadorTask",
      required: true,
      index: true,
    },
    ambassadorId: {
      type: Schema.Types.ObjectId,
      ref: "Ambassador",
      required: true,
      index: true,
    },
    proofType: {
      type: String,
      enum: ["url", "file"],
      required: true,
    },
    proofUrl: { type: String, required: true, trim: true },
    fileName: { type: String, trim: true },
    fileSizeBytes: { type: Number },
    fileMimeType: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewerNotes: { type: String, trim: true },
    reviewedBy: { type: String, trim: true },
    reviewedAt: { type: Date },
    pointsAwarded: { type: Number, default: 0, min: 0 },
    submittedAt: { type: Date, default: Date.now },
    resubmissionCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
)

AmbassadorTaskSubmissionSchema.index({ taskId: 1, ambassadorId: 1 }, { unique: true })

export const AmbassadorTaskSubmission: Model<IAmbassadorTaskSubmission> =
  mongoose.models.AmbassadorTaskSubmission ||
  mongoose.model<IAmbassadorTaskSubmission>(
    "AmbassadorTaskSubmission",
    AmbassadorTaskSubmissionSchema
  )

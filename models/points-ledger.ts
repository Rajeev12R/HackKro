import mongoose, { Schema, type Document, type Model } from "mongoose"

export type PointsSourceType = "referral" | "task" | "bonus" | "adjustment"

export interface IPointsLedger extends Document {
  ambassadorId: mongoose.Types.ObjectId
  sourceType: PointsSourceType
  sourceId?: string
  description: string
  points: number
  awardedBy: string
  createdAt: Date
  updatedAt: Date
}

const PointsLedgerSchema = new Schema<IPointsLedger>(
  {
    ambassadorId: {
      type: Schema.Types.ObjectId,
      ref: "Ambassador",
      required: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: ["referral", "task", "bonus", "adjustment"],
      required: true,
      index: true,
    },
    sourceId: { type: String, trim: true },
    description: { type: String, required: true, trim: true },
    points: { type: Number, required: true },
    awardedBy: { type: String, default: "system", trim: true },
  },
  {
    timestamps: true,
  }
)

PointsLedgerSchema.index({ ambassadorId: 1, createdAt: -1 })

export const PointsLedger: Model<IPointsLedger> =
  mongoose.models.PointsLedger ||
  mongoose.model<IPointsLedger>("PointsLedger", PointsLedgerSchema)

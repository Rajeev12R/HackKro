import mongoose, { Schema, type Document, type Model } from "mongoose"

export type ReferralStatus = "pending" | "verified" | "rejected"

export interface IReferral extends Document {
  ambassadorId: mongoose.Types.ObjectId
  referralCode: string
  referredName: string
  referredEmail: string
  eventId: string
  eventTitle: string
  registrationId?: string
  status: ReferralStatus
  pointsAwarded: number
  attributedAt: Date
  createdAt: Date
  updatedAt: Date
}

const ReferralSchema = new Schema<IReferral>(
  {
    ambassadorId: {
      type: Schema.Types.ObjectId,
      ref: "Ambassador",
      required: true,
      index: true,
    },
    referralCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    referredName: { type: String, required: true, trim: true },
    referredEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    eventId: {
      type: String,
      required: true,
      trim: true,
      default: "platform-signup",
    },
    eventTitle: {
      type: String,
      required: true,
      trim: true,
      default: "HackKro Platform Registration",
    },
    registrationId: { type: String, trim: true },
    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "verified",
      index: true,
    },
    pointsAwarded: {
      type: Number,
      default: 50,
      min: 0,
    },
    attributedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Prevent duplicate referral attribution for the same email + event
ReferralSchema.index({ referredEmail: 1, eventId: 1 }, { unique: true })

export const Referral: Model<IReferral> =
  mongoose.models.Referral || mongoose.model<IReferral>("Referral", ReferralSchema)

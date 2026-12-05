import mongoose, { Schema, type Document, type Model } from "mongoose"

export type AmbassadorApplicationStatus = "pending" | "approved" | "rejected"

export interface IAmbassador extends Document {
  name: string
  email: string
  passwordHash: string
  role: "ambassador"
  college: string
  branch?: string
  graduationYear?: string
  phone?: string
  city?: string
  linkedinUrl?: string
  bio?: string
  referralCode: string
  applicationStatus: AmbassadorApplicationStatus
  approvedAt?: Date
  approvedBy?: string
  rejectionReason?: string
  createdAt: Date
  updatedAt: Date
}

const AmbassadorSchema = new Schema<IAmbassador>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["ambassador"],
      default: "ambassador",
    },
    college: { type: String, required: true, trim: true },
    branch: { type: String, trim: true },
    graduationYear: { type: String, trim: true },
    phone: { type: String, trim: true },
    city: { type: String, trim: true },
    linkedinUrl: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 500 },
    referralCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    applicationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    approvedAt: { type: Date },
    approvedBy: { type: String },
    rejectionReason: { type: String },
  },
  {
    timestamps: true,
  }
)

export const Ambassador: Model<IAmbassador> =
  mongoose.models.Ambassador || mongoose.model<IAmbassador>("Ambassador", AmbassadorSchema)

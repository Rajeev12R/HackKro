import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { Ambassador } from "@/models/ambassador"
import {
  hashPassword,
  generateReferralCode,
  signAmbassadorToken,
  AMBASSADOR_TOKEN_COOKIE,
} from "@/lib/ambassador-auth"
import { cookies } from "next/headers"

export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, password, college, branch, graduationYear, phone, city, linkedinUrl } = body

    if (!name || !email || !password || !college) {
      return NextResponse.json(
        {
          success: false,
          message: "Please fill in all required fields (Name, Email, Password, College).",
        },
        { status: 400 }
      )
    }

    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters long." },
        { status: 400 }
      )
    }

    await connectToDatabase()

    const cleanEmail = String(email).trim().toLowerCase()
    const existing = await Ambassador.findOne({ email: cleanEmail })
    if (existing) {
      return NextResponse.json(
        { success: false, message: "An ambassador account with this email already exists." },
        { status: 409 }
      )
    }

    let referralCode = generateReferralCode(name)
    while (await Ambassador.findOne({ referralCode })) {
      referralCode = generateReferralCode(name)
    }

    const ambassador = new Ambassador({
      name: String(name).trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: "ambassador",
      college: String(college).trim(),
      branch: branch?.trim(),
      graduationYear: graduationYear?.trim(),
      phone: phone?.trim(),
      city: city?.trim(),
      linkedinUrl: linkedinUrl?.trim(),
      referralCode,
      applicationStatus: "pending",
    })

    await ambassador.save()

    const token = signAmbassadorToken({
      ambassadorId: ambassador._id.toString(),
      email: ambassador.email,
      name: ambassador.name,
      role: "ambassador",
      referralCode: ambassador.referralCode,
      applicationStatus: ambassador.applicationStatus,
    })

    const cookieStore = await cookies()
    cookieStore.set(AMBASSADOR_TOKEN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    })

    return NextResponse.json({
      success: true,
      message: "Ambassador application submitted successfully. Status: Pending Approval.",
      ambassador: {
        id: ambassador._id,
        name: ambassador.name,
        email: ambassador.email,
        role: ambassador.role,
        college: ambassador.college,
        branch: ambassador.branch,
        graduationYear: ambassador.graduationYear,
        phone: ambassador.phone,
        city: ambassador.city,
        linkedinUrl: ambassador.linkedinUrl,
        referralCode: ambassador.referralCode,
        applicationStatus: ambassador.applicationStatus,
      },
      token,
    })
  } catch (error: any) {
    console.error("Ambassador registration error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to register ambassador account." },
      { status: 500 }
    )
  }
}

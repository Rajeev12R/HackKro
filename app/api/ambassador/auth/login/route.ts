import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { Ambassador } from "@/models/ambassador"
import {
  verifyPassword,
  signAmbassadorToken,
  AMBASSADOR_TOKEN_COOKIE,
} from "@/lib/ambassador-auth"
import { cookies } from "next/headers"

export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Please provide both email and password." },
        { status: 400 }
      )
    }

    await connectToDatabase()

    const cleanEmail = String(email).trim().toLowerCase()
    const ambassador = await Ambassador.findOne({ email: cleanEmail })

    if (!ambassador) {
      return NextResponse.json(
        { success: false, message: "No ambassador account found with this email." },
        { status: 404 }
      )
    }

    if (!verifyPassword(String(password), ambassador.passwordHash)) {
      return NextResponse.json(
        { success: false, message: "Incorrect password. Please try again." },
        { status: 401 }
      )
    }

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
      message: "Login successful.",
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
        bio: ambassador.bio,
        referralCode: ambassador.referralCode,
        applicationStatus: ambassador.applicationStatus,
      },
      token,
    })
  } catch (error: any) {
    console.error("Ambassador login error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to log in." },
      { status: 500 }
    )
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { getAmbassadorFromRequest } from "@/lib/ambassador-auth"

export const dynamic = "force-dynamic"

export async function PUT(req: NextRequest) {
  try {
    const { ambassador } = await getAmbassadorFromRequest(req)
    if (!ambassador) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please log in." },
        { status: 401 }
      )
    }

    const body = await req.json()
    const { name, college, branch, graduationYear, phone, city, linkedinUrl, bio } = body

    if (name !== undefined) {
      if (!String(name).trim() || String(name).trim().length < 2) {
        return NextResponse.json(
          { success: false, message: "Name must be at least 2 characters." },
          { status: 400 }
        )
      }
      ambassador.name = String(name).trim()
    }

    if (college !== undefined) {
      if (!String(college).trim()) {
        return NextResponse.json(
          { success: false, message: "College / University name is required." },
          { status: 400 }
        )
      }
      ambassador.college = String(college).trim()
    }

    if (branch !== undefined) ambassador.branch = String(branch).trim()
    if (graduationYear !== undefined) ambassador.graduationYear = String(graduationYear).trim()
    if (phone !== undefined) {
      const cleanPhone = String(phone).trim()
      if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
        return NextResponse.json(
          { success: false, message: "Please provide a valid phone number." },
          { status: 400 }
        )
      }
      ambassador.phone = cleanPhone
    }
    if (city !== undefined) ambassador.city = String(city).trim()
    if (linkedinUrl !== undefined) {
      const cleanLinkedin = String(linkedinUrl).trim()
      if (cleanLinkedin && !/^https?:\/\/.+/i.test(cleanLinkedin)) {
        return NextResponse.json(
          { success: false, message: "LinkedIn URL must start with http:// or https://" },
          { status: 400 }
        )
      }
      ambassador.linkedinUrl = cleanLinkedin
    }
    if (bio !== undefined) {
      const cleanBio = String(bio).trim()
      if (cleanBio.length > 500) {
        return NextResponse.json(
          { success: false, message: "Bio cannot exceed 500 characters." },
          { status: 400 }
        )
      }
      ambassador.bio = cleanBio
    }

    await ambassador.save()

    return NextResponse.json({
      success: true,
      message: "Ambassador profile updated successfully.",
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
    })
  } catch (error: any) {
    console.error("Ambassador profile update error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to update profile." },
      { status: 500 }
    )
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { getAmbassadorFromRequest } from "@/lib/ambassador-auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const { ambassador } = await getAmbassadorFromRequest(req)

    if (!ambassador) {
      return NextResponse.json(
        { success: false, authenticated: false, message: "Not authenticated" },
        { status: 401 }
      )
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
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
        approvedAt: ambassador.approvedAt,
        rejectionReason: ambassador.rejectionReason,
        createdAt: ambassador.createdAt,
      },
    })
  } catch (error: any) {
    console.error("Ambassador /me error:", error)
    return NextResponse.json(
      { success: false, message: "Session check failed" },
      { status: 500 }
    )
  }
}

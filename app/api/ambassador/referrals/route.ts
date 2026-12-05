import { type NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { requireApprovedAmbassador, maskEmail } from "@/lib/ambassador-auth"
import { Ambassador } from "@/models/ambassador"
import { Referral } from "@/models/referral"
import { PointsLedger } from "@/models/points-ledger"

export const dynamic = "force-dynamic"

const REFERRAL_POINTS = 50

// GET: Retrieve ambassador's referral code, shareable link, and attributed referrals (privacy-safe)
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

    const query: any = { ambassadorId: ambassador._id }
    if (statusFilter !== "all") {
      query.status = statusFilter
    }

    const referrals = await Referral.find(query).sort({ attributedAt: -1 }).lean()

    // Mask sensitive participant emails so private personal info is never exposed
    const safeReferrals = referrals.map((ref) => ({
      id: ref._id,
      referredName: ref.referredName,
      referredEmailMasked: maskEmail(ref.referredEmail),
      eventId: ref.eventId,
      eventTitle: ref.eventTitle,
      status: ref.status,
      pointsAwarded: ref.pointsAwarded,
      attributedAt: ref.attributedAt,
    }))

    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const referralLink = `${appBaseUrl}/events?ref=${encodeURIComponent(ambassador.referralCode)}`

    return NextResponse.json({
      success: true,
      referralCode: ambassador.referralCode,
      referralLink,
      pointsPerVerifiedReferral: REFERRAL_POINTS,
      referrals: safeReferrals,
    })
  } catch (error: any) {
    console.error("Fetch referrals error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to load referrals." },
      { status: 500 }
    )
  }
}

// POST: Validate & attribute a referral (used by registration flow or attribution test)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { referralCode, referredName, referredEmail, eventId = "platform-signup", eventTitle = "HackKro Platform Registration", registrationId } = body

    if (!referralCode || !referredName || !referredEmail) {
      return NextResponse.json(
        {
          success: false,
          message: "Referral code, participant name, and participant email are required.",
        },
        { status: 400 }
      )
    }

    const cleanCode = String(referralCode).trim().toUpperCase()
    const cleanEmail = String(referredEmail).trim().toLowerCase()

    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid participant email." },
        { status: 400 }
      )
    }

    await connectToDatabase()

    // 1. Validate referral code belongs to an approved ambassador
    const ambassador = await Ambassador.findOne({ referralCode: cleanCode })
    if (!ambassador) {
      return NextResponse.json(
        { success: false, message: "Invalid referral code. No matching ambassador found." },
        { status: 404 }
      )
    }

    if (ambassador.applicationStatus !== "approved") {
      return NextResponse.json(
        {
          success: false,
          message: "Referral code belongs to an unapproved ambassador and cannot be attributed.",
        },
        { status: 403 }
      )
    }

    // 2. Prevent self-referrals
    if (ambassador.email.toLowerCase() === cleanEmail) {
      return NextResponse.json(
        {
          success: false,
          message: "Self-referrals are not permitted. You cannot refer your own email address.",
        },
        { status: 400 }
      )
    }

    // 3. Prevent duplicate referral attribution for the same email + event
    const cleanEventId = String(eventId).trim()
    const existing = await Referral.findOne({
      referredEmail: cleanEmail,
      eventId: cleanEventId,
    })

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Duplicate referral: This participant has already been attributed for this event.",
        },
        { status: 409 }
      )
    }

    // 4. Create verified referral record & award points in PointsLedger
    const referral = new Referral({
      ambassadorId: ambassador._id,
      referralCode: ambassador.referralCode,
      referredName: String(referredName).trim(),
      referredEmail: cleanEmail,
      eventId: cleanEventId,
      eventTitle: String(eventTitle).trim(),
      registrationId: registrationId?.trim(),
      status: "verified",
      pointsAwarded: REFERRAL_POINTS,
      attributedAt: new Date(),
    })

    await referral.save()

    await PointsLedger.create({
      ambassadorId: ambassador._id,
      sourceType: "referral",
      sourceId: referral._id.toString(),
      description: `Verified referral for ${referral.eventTitle} (${maskEmail(cleanEmail)})`,
      points: REFERRAL_POINTS,
      awardedBy: "system",
    })

    return NextResponse.json({
      success: true,
      message: "Referral attributed and points awarded successfully.",
      referral: {
        id: referral._id,
        referralCode: referral.referralCode,
        eventTitle: referral.eventTitle,
        status: referral.status,
        pointsAwarded: referral.pointsAwarded,
        attributedAt: referral.attributedAt,
      },
    })
  } catch (error: any) {
    console.error("Referral attribution error:", error)
    return NextResponse.json(
      { success: false, message: "Failed to attribute referral." },
      { status: 500 }
    )
  }
}

import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { AMBASSADOR_TOKEN_COOKIE } from "@/lib/ambassador-auth"

export const dynamic = "force-dynamic"

export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete(AMBASSADOR_TOKEN_COOKIE)
  return NextResponse.json({ success: true, message: "Logged out successfully." })
}

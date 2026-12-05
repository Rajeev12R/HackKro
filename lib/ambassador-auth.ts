import crypto from "crypto"
import { sign, verify } from "jsonwebtoken"
import { cookies } from "next/headers"
import type { NextRequest } from "next/server"
import connectToDatabase from "@/lib/mongoose"
import { Ambassador, type IAmbassador, type AmbassadorApplicationStatus } from "@/models/ambassador"

const JWT_SECRET = process.env.JWT_SECRET || "dev-jwt-secret-key-hackkro-2026"
export const AMBASSADOR_TOKEN_COOKIE = "ambassador-token"

export interface AmbassadorTokenPayload {
  ambassadorId: string
  email: string
  name: string
  role: "ambassador"
  referralCode: string
  applicationStatus: AmbassadorApplicationStatus
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex")
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex")
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false
  const [salt, originalHash] = storedHash.split(":")
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex")
  return hash === originalHash
}

export function generateReferralCode(name: string): string {
  const cleanName = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 5) || "USER"
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase()
  return `HK-CA-${cleanName}-${suffix}`
}

export function signAmbassadorToken(payload: AmbassadorTokenPayload): string {
  return sign(payload, JWT_SECRET, { expiresIn: "7d" })
}

export function verifyAmbassadorToken(token: string): AmbassadorTokenPayload | null {
  try {
    return verify(token, JWT_SECRET) as AmbassadorTokenPayload
  } catch {
    return null
  }
}

export function computeAmbassadorLevel(points: number): {
  level: string
  nextLevel: string | null
  pointsToNext: number
} {
  if (points >= 1000) {
    return { level: "Platinum Ambassador", nextLevel: null, pointsToNext: 0 }
  }
  if (points >= 500) {
    return { level: "Gold Ambassador", nextLevel: "Platinum Ambassador", pointsToNext: 1000 - points }
  }
  if (points >= 200) {
    return { level: "Silver Ambassador", nextLevel: "Gold Ambassador", pointsToNext: 500 - points }
  }
  return { level: "Bronze Ambassador", nextLevel: "Silver Ambassador", pointsToNext: 200 - points }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@")
  if (!local || !domain) return "***"
  const visible = local.slice(0, 2)
  return `${visible}***@${domain}`
}

export async function getAmbassadorFromRequest(
  req?: NextRequest
): Promise<{ ambassador: IAmbassador | null; tokenPayload: AmbassadorTokenPayload | null }> {
  try {
    let token: string | undefined

    if (req) {
      token = req.cookies.get(AMBASSADOR_TOKEN_COOKIE)?.value
      if (!token) {
        const authHeader = req.headers.get("authorization")
        if (authHeader && authHeader.startsWith("Bearer ")) {
          token = authHeader.substring(7)
        }
      }
    } else {
      const cookieStore = await cookies()
      token = cookieStore.get(AMBASSADOR_TOKEN_COOKIE)?.value
    }

    if (!token) {
      return { ambassador: null, tokenPayload: null }
    }

    const payload = verifyAmbassadorToken(token)
    if (!payload || !payload.ambassadorId || payload.role !== "ambassador") {
      return { ambassador: null, tokenPayload: null }
    }

    await connectToDatabase()
    const ambassador = await Ambassador.findById(payload.ambassadorId)
    if (!ambassador) {
      return { ambassador: null, tokenPayload: null }
    }

    return { ambassador, tokenPayload: payload }
  } catch (error) {
    console.error("Error authenticating ambassador:", error)
    return { ambassador: null, tokenPayload: null }
  }
}

/**
 * Helper to enforce that the requester is an authenticated AND approved ambassador.
 * Returns either the ambassador or a NextResponse error (401 or 403).
 */
export async function requireApprovedAmbassador(req: NextRequest) {
  const { ambassador } = await getAmbassadorFromRequest(req)
  if (!ambassador) {
    return { errorStatus: 401 as const, errorMessage: "Unauthorized. Please log in as a Campus Ambassador." }
  }
  if (ambassador.applicationStatus !== "approved") {
    return {
      errorStatus: 403 as const,
      errorMessage:
        ambassador.applicationStatus === "rejected"
          ? "Your Campus Ambassador application was not approved."
          : "Your Campus Ambassador application is pending approval. Access to ambassador tools is restricted until approved.",
    }
  }
  return { ambassador }
}

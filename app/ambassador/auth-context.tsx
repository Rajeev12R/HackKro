"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

export interface AmbassadorProfile {
  id: string
  name: string
  email: string
  role: "ambassador"
  college: string
  branch?: string
  graduationYear?: string
  phone?: string
  city?: string
  linkedinUrl?: string
  bio?: string
  referralCode: string
  applicationStatus: "pending" | "approved" | "rejected"
  approvedAt?: string
  rejectionReason?: string
  createdAt: string
}

interface AmbassadorAuthContextType {
  ambassador: AmbassadorProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  logout: () => Promise<void>
  refreshAuth: () => Promise<void>
}

const AmbassadorAuthContext = createContext<AmbassadorAuthContextType>({
  ambassador: null,
  isLoading: true,
  isAuthenticated: false,
  logout: async () => {},
  refreshAuth: async () => {},
})

export function AmbassadorAuthProvider({ children }: { children: React.ReactNode }) {
  const [ambassador, setAmbassador] = useState<AmbassadorProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/ambassador/auth/me")
      const data = await res.json()
      if (res.ok && data.authenticated && data.ambassador) {
        setAmbassador(data.ambassador)
      } else {
        setAmbassador(null)
      }
    } catch {
      setAmbassador(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkAuth()
  }, [pathname])

  useEffect(() => {
    if (!isLoading) {
      const isAuthRoute = pathname === "/ambassador/login"
      if (!ambassador && !isAuthRoute && pathname.startsWith("/ambassador")) {
        router.replace("/ambassador/login")
      } else if (ambassador && isAuthRoute) {
        router.replace("/ambassador/dashboard")
      }
    }
  }, [isLoading, ambassador, pathname, router])

  const logout = async () => {
    try {
      await fetch("/api/ambassador/auth/logout", { method: "POST" })
      setAmbassador(null)
      router.push("/ambassador/login")
    } catch (e) {
      console.error("Ambassador logout failed:", e)
    }
  }

  const refreshAuth = async () => {
    await checkAuth()
  }

  return (
    <AmbassadorAuthContext.Provider
      value={{
        ambassador,
        isLoading,
        isAuthenticated: !!ambassador,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AmbassadorAuthContext.Provider>
  )
}

export const useAmbassadorAuth = () => useContext(AmbassadorAuthContext)

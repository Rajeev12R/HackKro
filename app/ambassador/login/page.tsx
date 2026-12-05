"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Loader2, ShieldCheck, Sparkles, GraduationCap } from "lucide-react"

export default function AmbassadorLoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { refreshAuth } = useAmbassadorAuth()

  // Sign In State
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  // Application / Registration State
  const [regName, setRegName] = useState("")
  const [regEmail, setRegEmail] = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [college, setCollege] = useState("")
  const [branch, setBranch] = useState("")
  const [graduationYear, setGraduationYear] = useState("")
  const [phone, setPhone] = useState("")
  const [city, setCity] = useState("")
  const [isRegistering, setIsRegistering] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail || !loginPassword) {
      toast({
        title: "Required Fields Missing",
        description: "Please enter your email and password.",
        variant: "destructive",
      })
      return
    }

    setIsLoggingIn(true)
    try {
      const res = await fetch("/api/ambassador/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        toast({
          title: "Welcome back!",
          description: `Signed in as ${data.ambassador.name} (${data.ambassador.college}).`,
        })
        await refreshAuth()
        router.push("/ambassador/dashboard")
      } else {
        toast({
          title: "Login Failed",
          description: data.message || "Invalid credentials. Please try again.",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Could not connect to authentication service.",
        variant: "destructive",
      })
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!regName || !regEmail || !regPassword || !college) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in Name, Email, Password, and College.",
        variant: "destructive",
      })
      return
    }

    setIsRegistering(true)
    try {
      const res = await fetch("/api/ambassador/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          college,
          branch,
          graduationYear,
          phone,
          city,
        }),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        toast({
          title: "Application Submitted! 🎉",
          description: "Your Campus Ambassador profile is pending approval.",
        })
        await refreshAuth()
        router.push("/ambassador/profile")
      } else {
        toast({
          title: "Application Failed",
          description: data.message || "Failed to submit application.",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Could not connect to registration service.",
        variant: "destructive",
      })
    } finally {
      setIsRegistering(false)
    }
  }

  const fillDemoAccount = (type: "approved" | "pending") => {
    if (type === "approved") {
      setLoginEmail("ambassador@hackkro.com")
      setLoginPassword("ambassador123")
      toast({
        title: "Demo Credentials Loaded",
        description: "Loaded approved ambassador: ambassador@hackkro.com",
      })
    } else {
      setLoginEmail("pending.ca@campus.edu")
      setLoginPassword("campus123")
      toast({
        title: "Demo Credentials Loaded",
        description: "Loaded pending ambassador: pending.ca@campus.edu",
      })
    }
  }

  return (
    <div className="min-h-[85vh] bg-background text-foreground flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md my-8">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <Image
              src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
              alt="HackKro Logo"
              width={70}
              height={70}
              className="object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Campus Ambassador Portal
          </h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Track campus referrals, complete outreach tasks, earn points, and climb the national leaderboard.
          </p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid grid-cols-2 bg-muted p-1 mb-4 rounded-xl border">
            <TabsTrigger
              value="login"
              className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg shadow-sm"
            >
              Sign In
            </TabsTrigger>
            <TabsTrigger
              value="register"
              className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg shadow-sm"
            >
              Apply as Ambassador
            </TabsTrigger>
          </TabsList>

          {/* SIGN IN */}
          <TabsContent value="login">
            <Card className="shadow-lg border">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-lg">Ambassador Sign In</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Sign in with your HackKro Campus Ambassador credentials.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleLogin}>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-xs">
                      Ambassador Email
                    </Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="e.g. ambassador@hackkro.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="login-password" className="text-xs">
                      Password
                    </Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>

                  {/* Quick Demo Accounts */}
                  <div className="rounded-lg bg-muted/60 border p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>One-Click Demo Test Accounts:</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fillDemoAccount("approved")}
                        className="text-[11px] h-7 bg-background text-blue-600 dark:text-blue-400 border hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        Approved CA
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fillDemoAccount("pending")}
                        className="text-[11px] h-7 bg-background text-amber-600 dark:text-amber-400 border hover:bg-amber-50 dark:hover:bg-amber-950/40"
                      >
                        Pending CA
                      </Button>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="pt-2">
                  <Button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
                  >
                    {isLoggingIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isLoggingIn ? "Signing In..." : "Sign In to Ambassador Portal"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>

          {/* APPLY / REGISTER */}
          <TabsContent value="register">
            <Card className="shadow-lg border">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-lg">Apply for Campus Ambassador</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Represent HackKro at your college and unlock leadership perks.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleRegister}>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-name" className="text-xs">
                        Full Name *
                      </Label>
                      <Input
                        id="reg-name"
                        placeholder="Aarav Sharma"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email" className="text-xs">
                        College / Personal Email *
                      </Label>
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="aarav@college.edu"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password" className="text-xs">
                      Password (min 6 chars) *
                    </Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>

                  <div className="pt-2 border-t space-y-2">
                    <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>Campus Details</span>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="reg-college" className="text-xs">
                        College / University *
                      </Label>
                      <Input
                        id="reg-college"
                        placeholder="e.g. Meerut Institute of Technology"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="reg-branch" className="text-xs">
                          Branch / Degree
                        </Label>
                        <Input
                          id="reg-branch"
                          placeholder="B.Tech CSE"
                          value={branch}
                          onChange={(e) => setBranch(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="reg-grad" className="text-xs">
                          Graduation Year
                        </Label>
                        <Input
                          id="reg-grad"
                          placeholder="2027"
                          value={graduationYear}
                          onChange={(e) => setGraduationYear(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="reg-phone" className="text-xs">
                          Phone
                        </Label>
                        <Input
                          id="reg-phone"
                          placeholder="+91 98765 43210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="reg-city" className="text-xs">
                          City
                        </Label>
                        <Input
                          id="reg-city"
                          placeholder="Meerut"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="pt-2">
                  <Button
                    type="submit"
                    disabled={isRegistering}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
                  >
                    {isRegistering && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isRegistering ? "Submitting Application..." : "Submit Ambassador Application"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Role-Protected Access & Verified Attribution</span>
        </div>
      </div>
    </div>
  )
}

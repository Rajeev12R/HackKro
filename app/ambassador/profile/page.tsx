"use client"

import React, { useEffect, useState } from "react"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { CheckCircle2, AlertTriangle, XCircle, Save, Loader2 } from "lucide-react"

export default function AmbassadorProfilePage() {
  const { ambassador, refreshAuth } = useAmbassadorAuth()
  const { toast } = useToast()

  const [saving, setSaving] = useState(false)
  const [name, setName] = useState("")
  const [college, setCollege] = useState("")
  const [branch, setBranch] = useState("")
  const [graduationYear, setGraduationYear] = useState("")
  const [phone, setPhone] = useState("")
  const [city, setCity] = useState("")
  const [linkedinUrl, setLinkedinUrl] = useState("")
  const [bio, setBio] = useState("")

  useEffect(() => {
    if (ambassador) {
      setName(ambassador.name || "")
      setCollege(ambassador.college || "")
      setBranch(ambassador.branch || "")
      setGraduationYear(ambassador.graduationYear || "")
      setPhone(ambassador.phone || "")
      setCity(ambassador.city || "")
      setLinkedinUrl(ambassador.linkedinUrl || "")
      setBio(ambassador.bio || "")
    }
  }, [ambassador])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !college.trim()) {
      toast({
        title: "Validation Error",
        description: "Name and College / University are required.",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/ambassador/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          college,
          branch,
          graduationYear,
          phone,
          city,
          linkedinUrl,
          bio,
        }),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        toast({
          title: "Profile Updated ✅",
          description: "Your Campus Ambassador details have been saved.",
        })
        await refreshAuth()
      } else {
        toast({
          title: "Update Failed",
          description: data.message || "Could not update profile.",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Failed to connect to profile service.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const status = ambassador?.applicationStatus || "pending"

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Ambassador Profile</h1>
        <p className="text-xs text-muted-foreground mt-1">
          View your application approval status and keep your campus contact details up to date.
        </p>
      </div>

      {/* Application Status Card */}
      <Card className="border">
        <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                status === "approved"
                  ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                  : status === "rejected"
                  ? "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                  : "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
              }`}
            >
              {status === "approved" ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : status === "rejected" ? (
                <XCircle className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground text-sm">
                  {status === "approved"
                    ? "Approved Campus Ambassador"
                    : status === "rejected"
                    ? "Application Not Approved"
                    : "Application Pending Review"}
                </span>
                {status === "approved" ? (
                  <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                    Active
                  </Badge>
                ) : status === "rejected" ? (
                  <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 text-[10px]">
                    Rejected
                  </Badge>
                ) : (
                  <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[10px]">
                    Pending
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {status === "approved"
                  ? "You have full access to referral tracking, assigned tasks, points ledger, and the leaderboard."
                  : status === "rejected"
                  ? ambassador?.rejectionReason || "Contact HackKro support for clarification."
                  : "Our team is reviewing your campus ambassador application. You can still update your profile fields below."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Editable Profile Form */}
      <Card className="border">
        <form onSubmit={handleSave}>
          <CardHeader>
            <CardTitle className="text-base">Personal & Campus Information</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Validated server-side on save. Email and referral code are permanent.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-name" className="text-xs">
                  Full Name *
                </Label>
                <Input
                  id="prof-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-email" className="text-xs">
                  Account Email (Permanent)
                </Label>
                <Input
                  id="prof-email"
                  value={ambassador?.email || ""}
                  disabled
                  className="bg-muted cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-college" className="text-xs">
                  College / University *
                </Label>
                <Input
                  id="prof-college"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-ref" className="text-xs">
                  Referral Code (Permanent)
                </Label>
                <Input
                  id="prof-ref"
                  value={ambassador?.referralCode || ""}
                  disabled
                  className="bg-muted font-mono cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-branch" className="text-xs">
                  Branch / Degree
                </Label>
                <Input
                  id="prof-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="B.Tech CSE"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-grad" className="text-xs">
                  Graduation Year
                </Label>
                <Input
                  id="prof-grad"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="2027"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-city" className="text-xs">
                  City
                </Label>
                <Input
                  id="prof-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Meerut"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-phone" className="text-xs">
                  Phone Number
                </Label>
                <Input
                  id="prof-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-linkedin" className="text-xs">
                  LinkedIn Profile URL
                </Label>
                <Input
                  id="prof-linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-bio" className="text-xs">
                Campus Leadership Bio (max 500 chars)
              </Label>
              <Textarea
                id="prof-bio"
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your campus clubs, tech communities, and outreach goals..."
                className="text-xs"
              />
            </div>
          </CardContent>

          <CardFooter className="pt-2 border-t flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs gap-1.5 shadow-sm"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <Save className="h-3.5 w-3.5" />
              <span>Save Profile</span>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

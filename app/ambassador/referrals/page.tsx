"use client"

import React, { useEffect, useState } from "react"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Copy,
  Check,
  Share2,
  Users,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Lock,
} from "lucide-react"
import Link from "next/link"

interface SafeReferral {
  id: string
  referredName: string
  referredEmailMasked: string
  eventId: string
  eventTitle: string
  status: "pending" | "verified" | "rejected"
  pointsAwarded: number
  attributedAt: string
}

export default function AmbassadorReferralsPage() {
  const { ambassador } = useAmbassadorAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [referralCode, setReferralCode] = useState("")
  const [referralLink, setReferralLink] = useState("")
  const [pointsPerReferral, setPointsPerReferral] = useState(50)
  const [referrals, setReferrals] = useState<SafeReferral[]>([])
  const [statusFilter, setStatusFilter] = useState("all")
  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null)

  const isApproved = ambassador?.applicationStatus === "approved"

  const loadReferrals = async () => {
    if (!isApproved) {
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/ambassador/referrals?status=${encodeURIComponent(statusFilter)}`)
      const data = await res.json()
      if (res.ok && data.success) {
        setReferralCode(data.referralCode)
        setReferralLink(data.referralLink)
        setPointsPerReferral(data.pointsPerVerifiedReferral || 50)
        setReferrals(data.referrals || [])
      } else {
        setErrorMsg(data.message || "Failed to load referrals.")
      }
    } catch {
      setErrorMsg("Unable to connect to referral tracking service.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (ambassador) loadReferrals()
  }, [ambassador, statusFilter])

  const handleCopy = async (text: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedType(type)
      toast({
        title: type === "code" ? "Referral Code Copied" : "Referral Link Copied",
        description: `Copied ${text} to clipboard.`,
      })
      setTimeout(() => setCopiedType(null), 2000)
    } catch {
      toast({
        title: "Copy Failed",
        description: "Could not access clipboard. Please copy manually.",
        variant: "destructive",
      })
    }
  }

  if (!isApproved) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <Card className="border p-8 text-center space-y-3">
          <Lock className="h-8 w-8 text-amber-600 dark:text-amber-400 mx-auto" />
          <h2 className="text-lg font-bold">Referral Tracking Locked</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Your referral code and attribution tracker become active once your Campus Ambassador
            application is approved.
          </p>
          <Link href="/ambassador/profile">
            <Button size="sm" variant="outline" className="text-xs">
              View Application Status
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Referral Tracking</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Share your unique referral code or link. Earn{" "}
            <strong className="text-foreground">{pointsPerReferral} points</strong> per verified
            participant registration.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Self & duplicate referrals blocked server-side</span>
        </div>
      </div>

      {/* Shareable Code & Link Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Your Unique Referral Code</CardTitle>
            <CardDescription className="text-xs">
              Participants can enter this code during HackKro event registration.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Input
              readOnly
              value={referralCode || ambassador?.referralCode || ""}
              className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-muted/40"
              aria-label="Referral Code"
            />
            <Button
              type="button"
              onClick={() => handleCopy(referralCode || ambassador?.referralCode || "", "code")}
              className="bg-blue-600 hover:bg-blue-700 text-white shrink-0 gap-1.5 text-xs"
            >
              {copiedType === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedType === "code" ? "Copied" : "Copy Code"}</span>
            </Button>
          </CardContent>
        </Card>

        <Card className="border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Shareable Registration Link</CardTitle>
            <CardDescription className="text-xs">
              Direct link to HackKro Events with your referral tag pre-attached.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Input
              readOnly
              value={referralLink}
              className="text-xs bg-muted/40"
              aria-label="Shareable Referral Link"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => handleCopy(referralLink, "link")}
              className="shrink-0 gap-1.5 text-xs"
            >
              {copiedType === "link" ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span>{copiedType === "link" ? "Copied" : "Copy Link"}</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-foreground">Attributed Referrals</h2>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] h-9 text-xs" aria-label="Filter referrals by status">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Referrals Table */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-xs text-muted-foreground">Loading attributed referrals...</p>
        </div>
      ) : errorMsg ? (
        <Card className="border-rose-200 dark:border-rose-900 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-sm font-medium">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={loadReferrals} className="text-xs gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : referrals.length === 0 ? (
        <Card className="border-dashed p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No Referrals Attributed Yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
            {statusFilter !== "all"
              ? "No referrals match the selected status filter."
              : "Share your referral code or link with students on your campus. Attributed signups will appear here."}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden border shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="text-xs">Participant</TableHead>
                  <TableHead className="text-xs">Event / Opportunity</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-center">Points Awarded</TableHead>
                  <TableHead className="text-xs text-right">Attributed Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((ref) => (
                  <TableRow key={ref.id} className="hover:bg-muted/40 transition-colors">
                    <TableCell>
                      <div className="font-semibold text-xs text-foreground">{ref.referredName}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        {ref.referredEmailMasked}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-foreground">{ref.eventTitle}</TableCell>
                    <TableCell>
                      {ref.status === "verified" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                          Verified
                        </Badge>
                      ) : ref.status === "pending" ? (
                        <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[10px]">
                          Pending
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 text-[10px]">
                          Rejected
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      +{ref.pointsAwarded} pts
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {new Date(ref.attributedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  )
}

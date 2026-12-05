"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  Users,
  Award,
  Trophy,
  ClipboardCheck,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  AlertCircle,
  Lock,
  RefreshCw,
} from "lucide-react"

interface OverviewData {
  verifiedReferrals: number
  pendingReferrals: number
  totalReferrals: number
  approvedPoints: number
  level: string
  nextLevel: string | null
  pointsToNext: number
  rank: number | null
  totalAmbassadors: number
  assignedTasksCount: number
  pendingTasksCount: number
  underReviewTasksCount: number
  completedTasksCount: number
}

export default function AmbassadorDashboardPage() {
  const { ambassador } = useAmbassadorAuth()
  const { toast } = useToast()

  const [overview, setOverview] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const isApproved = ambassador?.applicationStatus === "approved"

  const loadOverview = async () => {
    if (!isApproved) {
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/ambassador/dashboard/overview")
      const data = await res.json()
      if (res.ok && data.success) {
        setOverview(data.overview)
      } else {
        setErrorMsg(data.message || "Failed to load overview metrics.")
      }
    } catch {
      setErrorMsg("Unable to connect to the server. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (ambassador) {
      loadOverview()
    }
  }, [ambassador])

  const copyReferralCode = async () => {
    if (!ambassador?.referralCode) return
    try {
      await navigator.clipboard.writeText(ambassador.referralCode)
      setCopied(true)
      toast({
        title: "Referral Code Copied",
        description: `Copied ${ambassador.referralCode} to clipboard.`,
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        title: "Copy Failed",
        description: "Please copy the code manually.",
        variant: "destructive",
      })
    }
  }

  if (!isApproved) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <Card className="border shadow-sm">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-3">
              <Lock className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl">Ambassador Tools Locked</CardTitle>
            <CardDescription className="text-xs max-w-md mx-auto">
              Your application status is currently{" "}
              <strong className="uppercase text-foreground">{ambassador?.applicationStatus}</strong>.
              Once approved by the HackKro team, your referral link, tasks, points ledger, and
              leaderboard rank will appear here.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pt-4">
            <Link href="/ambassador/profile">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white text-xs">
                Review Your Ambassador Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Ambassador Overview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Representing <strong className="text-foreground">{ambassador?.college}</strong>
            {ambassador?.city ? ` • ${ambassador.city}` : ""}
          </p>
        </div>

        {/* Quick Referral Code Pill */}
        <div className="flex items-center gap-2 bg-muted/60 border rounded-xl px-3 py-2">
          <div className="text-xs">
            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">
              Your Referral Code
            </span>
            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
              {ambassador?.referralCode}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copyReferralCode}
            className="h-8 text-xs gap-1.5 ml-2"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      </div>

      {/* Loading / Error / Data */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-sm text-muted-foreground">Loading your ambassador metrics...</p>
        </div>
      ) : errorMsg ? (
        <Card className="border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-rose-600 dark:text-rose-400 mx-auto" />
          <p className="text-sm font-medium text-foreground">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={loadOverview} className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : (
        <>
          {/* 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="hover:shadow-md transition-shadow border">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Verified Referrals
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Users className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-foreground">
                  {overview?.verifiedReferrals ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {overview?.pendingReferrals
                    ? `${overview.pendingReferrals} pending verification`
                    : overview?.verifiedReferrals === 0
                    ? "Share your referral link to start"
                    : "All attributed referrals verified"}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow border">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Approved Points
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Award className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-foreground">
                  {overview?.approvedPoints ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {overview?.nextLevel
                    ? `${overview.pointsToNext} pts to ${overview.nextLevel}`
                    : "Top tier achieved"}
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow border">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Rank & Level
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Trophy className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-foreground">
                  {overview?.rank ? `#${overview.rank}` : "—"}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 text-[10px]">
                    {overview?.level || "Bronze Ambassador"}
                  </Badge>
                  {overview?.totalAmbassadors ? (
                    <span className="text-[11px] text-muted-foreground">
                      of {overview.totalAmbassadors}
                    </span>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow border">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Assigned Tasks
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-foreground">
                  {overview?.assignedTasksCount ?? 0}
                </div>
                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    {overview?.pendingTasksCount ?? 0} Pending
                  </span>
                  <span>•</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {overview?.completedTasksCount ?? 0} Approved
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-base">Share Your Referral Link</CardTitle>
                <CardDescription className="text-xs">
                  Earn 50 points for every verified participant registration using your link.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/ambassador/referrals">
                  <Button variant="outline" size="sm" className="w-full justify-between text-xs">
                    <span>Open Referral Tracker</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-base">Complete Assigned Tasks</CardTitle>
                <CardDescription className="text-xs">
                  Submit proof links or files before deadlines to earn bonus ambassador points.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/ambassador/tasks">
                  <Button variant="outline" size="sm" className="w-full justify-between text-xs">
                    <span>
                      View Tasks ({overview?.pendingTasksCount ?? 0} pending)
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-base">Points & Leaderboard</CardTitle>
                <CardDescription className="text-xs">
                  Inspect your transparent points ledger and compare your rank across campuses.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/ambassador/leaderboard">
                  <Button variant="outline" size="sm" className="w-full justify-between text-xs">
                    <span>View Standings</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

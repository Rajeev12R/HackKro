"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Trophy,
  Award,
  Loader2,
  AlertCircle,
  RefreshCw,
  Lock,
  Sparkles,
  History,
} from "lucide-react"

interface LedgerEntry {
  id: string
  sourceType: "referral" | "task" | "bonus" | "adjustment"
  description: string
  points: number
  awardedBy: string
  createdAt: string
}

interface LeaderboardEntry {
  rank: number
  id: string
  name: string
  college: string
  city: string
  points: number
  verifiedReferrals: number
  level: string
  isCurrentUser: boolean
}

export default function AmbassadorLeaderboardPage() {
  const { ambassador } = useAmbassadorAuth()
  const isApproved = ambassador?.applicationStatus === "approved"

  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Points state
  const [summary, setSummary] = useState<any>(null)
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [sourceFilter, setSourceFilter] = useState("all")

  // Leaderboard state
  const [rankingPeriod, setRankingPeriod] = useState("Season 2026")
  const [currentUserStanding, setCurrentUserStanding] = useState<LeaderboardEntry | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const loadData = async () => {
    if (!isApproved) {
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      const [pointsRes, lbRes] = await Promise.all([
        fetch(`/api/ambassador/points?source=${encodeURIComponent(sourceFilter)}`),
        fetch(`/api/ambassador/leaderboard?page=${page}&limit=10`),
      ])

      const pointsData = await pointsRes.json()
      const lbData = await lbRes.json()

      if (pointsRes.ok && pointsData.success) {
        setSummary(pointsData.summary)
        setLedger(pointsData.ledger || [])
      } else {
        setErrorMsg(pointsData.message || "Failed to load points ledger.")
      }

      if (lbRes.ok && lbData.success) {
        setRankingPeriod(lbData.rankingPeriod || "Season 2026")
        setCurrentUserStanding(lbData.currentUserStanding || null)
        setLeaderboard(lbData.leaderboard || [])
        setTotalPages(lbData.pagination?.totalPages || 1)
      }
    } catch {
      setErrorMsg("Unable to connect to points & leaderboard service.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (ambassador) loadData()
  }, [ambassador, sourceFilter, page])

  if (!isApproved) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <Card className="border p-8 text-center space-y-3">
          <Lock className="h-8 w-8 text-amber-600 dark:text-amber-400 mx-auto" />
          <h2 className="text-lg font-bold">Points & Leaderboard Locked</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Your points ledger and leaderboard standing unlock once your Campus Ambassador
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
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Points Ledger & Leaderboard
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Transparent record of backend-awarded points and live standings ({rankingPeriod}).
          </p>
        </div>

        {currentUserStanding && (
          <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <div className="text-xs">
              <div className="text-muted-foreground">Your Current Rank</div>
              <div className="font-bold text-foreground">
                #{currentUserStanding.rank} • {currentUserStanding.points} pts
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-xs text-muted-foreground">Calculating standings and points ledger...</p>
        </div>
      ) : errorMsg ? (
        <Card className="border-rose-200 dark:border-rose-900 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-sm font-medium">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={loadData} className="text-xs gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-4 border">
              <div className="text-xs text-muted-foreground font-medium">Total Approved Points</div>
              <div className="text-2xl font-black text-foreground mt-1">
                {summary?.totalPoints ?? 0}
              </div>
              <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold mt-1">
                {summary?.level}
              </div>
            </Card>
            <Card className="p-4 border">
              <div className="text-xs text-muted-foreground font-medium">From Referrals</div>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
                {summary?.referralPoints ?? 0}
              </div>
            </Card>
            <Card className="p-4 border">
              <div className="text-xs text-muted-foreground font-medium">From Tasks</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {summary?.taskPoints ?? 0}
              </div>
            </Card>
            <Card className="p-4 border">
              <div className="text-xs text-muted-foreground font-medium">Bonuses & Adjustments</div>
              <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
                {summary?.bonusPoints ?? 0}
              </div>
            </Card>
          </div>

          <Tabs defaultValue="leaderboard" className="space-y-4">
            <TabsList className="bg-muted p-1 rounded-xl border">
              <TabsTrigger value="leaderboard" className="text-xs rounded-lg">
                National Leaderboard
              </TabsTrigger>
              <TabsTrigger value="ledger" className="text-xs rounded-lg">
                Points History ({ledger.length})
              </TabsTrigger>
            </TabsList>

            {/* LEADERBOARD TAB */}
            <TabsContent value="leaderboard">
              {leaderboard.length === 0 ? (
                <Card className="border-dashed p-12 text-center">
                  <Trophy className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
                  <h3 className="text-base font-semibold">No Standings Yet</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Approved ambassadors will appear on the leaderboard once points are calculated.
                  </p>
                </Card>
              ) : (
                <Card className="overflow-hidden border shadow-sm">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead className="text-xs w-20">Rank</TableHead>
                          <TableHead className="text-xs">Ambassador</TableHead>
                          <TableHead className="text-xs">Campus / City</TableHead>
                          <TableHead className="text-xs">Tier</TableHead>
                          <TableHead className="text-xs text-center">Referrals</TableHead>
                          <TableHead className="text-xs text-right">Points</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leaderboard.map((row) => (
                          <TableRow
                            key={row.id}
                            className={
                              row.isCurrentUser
                                ? "bg-blue-50/70 dark:bg-blue-950/30 font-medium"
                                : "hover:bg-muted/40"
                            }
                          >
                            <TableCell className="font-black text-sm">
                              {row.rank === 1 ? (
                                <span className="text-amber-500">#1 🏆</span>
                              ) : row.rank === 2 ? (
                                <span className="text-slate-400">#2 🥈</span>
                              ) : row.rank === 3 ? (
                                <span className="text-amber-700 dark:text-amber-600">#3 🥉</span>
                              ) : (
                                `#${row.rank}`
                              )}
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="font-semibold text-foreground">{row.name}</span>
                              {row.isCurrentUser && (
                                <Badge className="ml-2 bg-blue-600 text-white text-[10px]">
                                  You
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              <div className="text-foreground">{row.college}</div>
                              <div className="text-[11px]">{row.city}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px]">
                                {row.level}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center text-xs font-semibold">
                              {row.verifiedReferrals}
                            </TableCell>
                            <TableCell className="text-right font-black text-xs text-blue-600 dark:text-blue-400">
                              {row.points} pts
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {totalPages > 1 && (
                    <div className="p-3 border-t flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Page {page} of {totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="h-7 text-xs"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                          className="h-7 text-xs"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </TabsContent>

            {/* POINTS LEDGER TAB */}
            <TabsContent value="ledger" className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Points are awarded exclusively via verified backend rules.</span>
                </div>

                <Select value={sourceFilter} onValueChange={setSourceFilter}>
                  <SelectTrigger className="w-[160px] h-9 text-xs" aria-label="Filter points by source">
                    <SelectValue placeholder="All Sources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="referral">Referrals</SelectItem>
                    <SelectItem value="task">Tasks</SelectItem>
                    <SelectItem value="bonus">Bonuses</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {ledger.length === 0 ? (
                <Card className="border-dashed p-12 text-center">
                  <History className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
                  <h3 className="text-base font-semibold">No Points Activity Yet</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Verified referrals and approved tasks will appear here as ledger entries.
                  </p>
                </Card>
              ) : (
                <Card className="overflow-hidden border shadow-sm">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead className="text-xs">Source</TableHead>
                          <TableHead className="text-xs">Description</TableHead>
                          <TableHead className="text-xs">Awarded By</TableHead>
                          <TableHead className="text-xs text-center">Points</TableHead>
                          <TableHead className="text-xs text-right">Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ledger.map((entry) => (
                          <TableRow key={entry.id} className="hover:bg-muted/40">
                            <TableCell>
                              <Badge variant="outline" className="text-[10px] uppercase">
                                {entry.sourceType}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs font-medium text-foreground">
                              {entry.description}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {entry.awardedBy}
                            </TableCell>
                            <TableCell className="text-center font-bold text-xs text-emerald-600 dark:text-emerald-400">
                              {entry.points >= 0 ? `+${entry.points}` : entry.points} pts
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">
                              {new Date(entry.createdAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}

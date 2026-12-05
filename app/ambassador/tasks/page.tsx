"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useAmbassadorAuth } from "../auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import {
  ClipboardCheck,
  Calendar,
  Award,
  Upload,
  Link2,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  ExternalLink,
} from "lucide-react"

interface TaskItem {
  id: string
  title: string
  description: string
  instructions?: string
  category: string
  points: number
  deadline: string
  isPastDeadline: boolean
  allowedProofFormats: ("url" | "file")[]
  maxFileSizeMB: number
  submissionStatus: "not_submitted" | "pending" | "approved" | "rejected"
  submission: {
    id: string
    proofType: "url" | "file"
    proofUrl: string
    fileName?: string
    notes?: string
    status: "pending" | "approved" | "rejected"
    reviewerNotes?: string
    pointsAwarded: number
    submittedAt: string
    resubmissionCount: number
  } | null
}

export default function AmbassadorTasksPage() {
  const { ambassador } = useAmbassadorAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [statusFilter, setStatusFilter] = useState("all")

  // Submit Proof Dialog
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [proofType, setProofType] = useState<"url" | "file">("url")
  const [proofUrl, setProofUrl] = useState("")
  const [fileName, setFileName] = useState("")
  const [fileSizeBytes, setFileSizeBytes] = useState<number | undefined>(undefined)
  const [fileMimeType, setFileMimeType] = useState<string | undefined>(undefined)
  const [notes, setNotes] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const isApproved = ambassador?.applicationStatus === "approved"

  const loadTasks = async () => {
    if (!isApproved) {
      setLoading(false)
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/ambassador/tasks?status=${encodeURIComponent(statusFilter)}`)
      const data = await res.json()
      if (res.ok && data.success) {
        setTasks(data.tasks || [])
      } else {
        setErrorMsg(data.message || "Failed to load assigned tasks.")
      }
    } catch {
      setErrorMsg("Unable to connect to tasks service.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (ambassador) loadTasks()
  }, [ambassador, statusFilter])

  const openSubmitDialog = (task: TaskItem) => {
    setActiveTask(task)
    const defaultFormat = task.allowedProofFormats.includes("url") ? "url" : "file"
    setProofType(task.submission?.proofType || defaultFormat)
    setProofUrl(task.submission?.proofType === "url" ? task.submission.proofUrl : "")
    setFileName(task.submission?.fileName || "")
    setFileSizeBytes(undefined)
    setFileMimeType(undefined)
    setNotes(task.submission?.notes || "")
    setDialogOpen(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !activeTask) return

    const maxBytes = (activeTask.maxFileSizeMB || 5) * 1024 * 1024
    if (file.size > maxBytes) {
      toast({
        title: "File Too Large",
        description: `Maximum allowed file size is ${activeTask.maxFileSizeMB || 5} MB.`,
        variant: "destructive",
      })
      e.target.value = ""
      return
    }

    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"]
    if (!allowed.includes(file.type.toLowerCase())) {
      toast({
        title: "Unsupported File Format",
        description: "Please upload a PNG, JPG, WEBP, or PDF file.",
        variant: "destructive",
      })
      e.target.value = ""
      return
    }

    setFileName(file.name)
    setFileSizeBytes(file.size)
    setFileMimeType(file.type)

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTask) return

    if (!proofUrl.trim()) {
      toast({
        title: "Proof Required",
        description: proofType === "url" ? "Please enter a valid proof URL." : "Please select a file to upload.",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/ambassador/tasks/${activeTask.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofType,
          proofUrl,
          fileName: proofType === "file" ? fileName : undefined,
          fileSizeBytes: proofType === "file" ? fileSizeBytes : undefined,
          fileMimeType: proofType === "file" ? fileMimeType : undefined,
          notes,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        toast({
          title: "Proof Submitted ✅",
          description: data.message,
        })
        setDialogOpen(false)
        loadTasks()
      } else {
        toast({
          title: "Submission Failed",
          description: data.message || "Could not submit task proof.",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Failed to connect to task submission service.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (status: TaskItem["submissionStatus"]) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1 text-[10px]">
            <CheckCircle2 className="h-3 w-3" />
            Approved
          </Badge>
        )
      case "pending":
        return (
          <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 gap-1 text-[10px]">
            <Clock className="h-3 w-3" />
            Pending Review
          </Badge>
        )
      case "rejected":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 gap-1 text-[10px]">
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        )
      default:
        return (
          <Badge className="bg-muted text-muted-foreground border text-[10px]">
            Not Submitted
          </Badge>
        )
    }
  }

  if (!isApproved) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <Card className="border p-8 text-center space-y-3">
          <Lock className="h-8 w-8 text-amber-600 dark:text-amber-400 mx-auto" />
          <h2 className="text-lg font-bold">Assigned Tasks Locked</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Assigned tasks and proof submissions are available once your Campus Ambassador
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
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Assigned Tasks & Proof</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Complete outreach missions before their deadlines and submit verifiable proof to earn points.
          </p>
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px] h-9 text-xs" aria-label="Filter tasks by status">
            <SelectValue placeholder="All Tasks" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tasks</SelectItem>
            <SelectItem value="not_submitted">Not Submitted</SelectItem>
            <SelectItem value="pending">Pending Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected (Resubmit)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-xs text-muted-foreground">Loading assigned tasks...</p>
        </div>
      ) : errorMsg ? (
        <Card className="border-rose-200 dark:border-rose-900 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-sm font-medium">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={loadTasks} className="text-xs gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : tasks.length === 0 ? (
        <Card className="border-dashed p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">No Tasks Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
            {statusFilter !== "all"
              ? "No tasks match your selected status filter."
              : "New campus outreach tasks will appear here once assigned by the HackKro team."}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((task) => {
            const canSubmit = task.submissionStatus !== "approved" && !task.isPastDeadline
            return (
              <Card key={task.id} className="border flex flex-col justify-between hover:shadow-md transition-shadow">
                <CardHeader className="pb-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 text-[10px] uppercase">
                      {task.category.replace("_", " ")}
                    </Badge>
                    {getStatusBadge(task.submissionStatus)}
                  </div>
                  <CardTitle className="text-base">{task.title}</CardTitle>
                  <CardDescription className="text-xs">{task.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  {task.instructions && (
                    <div className="p-2.5 rounded-lg bg-muted/50 border text-muted-foreground">
                      <strong className="text-foreground">Instructions:</strong> {task.instructions}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                      <Award className="h-4 w-4" />
                      +{task.points} Points
                    </span>
                    <span
                      className={`flex items-center gap-1.5 ${
                        task.isPastDeadline ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-muted-foreground"
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Due {new Date(task.deadline).toLocaleDateString()}
                      {task.isPastDeadline && " (Closed)"}
                    </span>
                  </div>

                  {/* Feedback if submitted */}
                  {task.submission && (
                    <div className="p-2.5 rounded-lg border bg-card space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          Submitted ({task.submission.proofType.toUpperCase()}):{" "}
                          {new Date(task.submission.submittedAt).toLocaleDateString()}
                        </span>
                        {task.submission.proofType === "url" && (
                          <a
                            href={task.submission.proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                          >
                            View Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {task.submission.fileName && (
                        <div className="text-[11px] font-medium text-foreground">
                          File: {task.submission.fileName}
                        </div>
                      )}
                      {task.submission.reviewerNotes && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-300 pt-1 border-t">
                          <strong>Reviewer Feedback:</strong> {task.submission.reviewerNotes}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>

                <CardFooter className="pt-2 border-t flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    Allowed: {task.allowedProofFormats.map((f) => f.toUpperCase()).join(" / ")}
                  </span>

                  {task.submissionStatus === "approved" ? (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      +{task.submission?.pointsAwarded || task.points} pts credited
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!canSubmit}
                      onClick={() => openSubmitDialog(task)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8"
                    >
                      {task.submissionStatus === "rejected"
                        ? "Resubmit Proof"
                        : task.submissionStatus === "pending"
                        ? "Update Proof"
                        : "Submit Proof"}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {/* Submit Proof Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">Submit Task Proof</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {activeTask?.title} • Reward: +{activeTask?.points} pts
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitProof} className="space-y-4 py-2">
            {activeTask && activeTask.allowedProofFormats.length > 1 && (
              <div className="space-y-1.5">
                <Label className="text-xs">Proof Format</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={proofType === "url" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setProofType("url")
                      setProofUrl("")
                    }}
                    className={`text-xs gap-1.5 ${proofType === "url" ? "bg-blue-600 text-white" : ""}`}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Proof URL
                  </Button>
                  <Button
                    type="button"
                    variant={proofType === "file" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setProofType("file")
                      setProofUrl("")
                    }}
                    className={`text-xs gap-1.5 ${proofType === "file" ? "bg-blue-600 text-white" : ""}`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload File
                  </Button>
                </div>
              </div>
            )}

            {proofType === "url" ? (
              <div className="space-y-1.5">
                <Label htmlFor="proof-url" className="text-xs">
                  Verifiable Proof URL *
                </Label>
                <Input
                  id="proof-url"
                  type="url"
                  placeholder="https://www.linkedin.com/posts/..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Must start with http:// or https://
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="proof-file" className="text-xs">
                  Upload Screenshot / Document (PNG, JPG, WEBP, PDF • Max {activeTask?.maxFileSizeMB || 5}MB) *
                </Label>
                <Input
                  id="proof-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleFileChange}
                />
                {fileName && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Selected: {fileName}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="proof-notes" className="text-xs">
                Notes / Summary (Optional)
              </Label>
              <Textarea
                id="proof-notes"
                rows={3}
                placeholder="Add context about your outreach activity or attendance..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Submit Proof</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

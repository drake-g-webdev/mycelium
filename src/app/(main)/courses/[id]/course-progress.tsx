"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Loader2 } from "lucide-react"
import Link from "next/link"

interface ProgressData {
  courseId: string
  totalLessons: number
  completedLessons: number
  percentComplete: number
  totalTimeSpent: number
}

export function CourseProgress({ courseId }: { courseId: string }) {
  const { data: session, status } = useSession()
  const [progress, setProgress] = useState<ProgressData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchProgress() {
      if (status === "loading") return

      if (!session?.user) {
        setLoading(false)
        return
      }

      try {
        const res = await fetch(`/api/progress?courseId=${courseId}`)
        if (res.ok) {
          const data = await res.json()
          setProgress(data)
        }
      } catch (error) {
        console.error("Failed to fetch progress:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchProgress()
  }, [courseId, session, status])

  if (loading || status === "loading") {
    return (
      <Card className="mb-8">
        <CardContent className="py-6">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Loading progress...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!session?.user) {
    return (
      <Card className="mb-8">
        <CardContent className="py-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Your Progress</span>
            <span className="text-sm text-muted-foreground">--</span>
          </div>
          <Progress value={0} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">
            <Link href="/login" className="text-primary hover:underline">Sign in</Link> to track your progress
          </p>
        </CardContent>
      </Card>
    )
  }

  const percentComplete = progress?.percentComplete ?? 0
  const completedLessons = progress?.completedLessons ?? 0
  const totalLessons = progress?.totalLessons ?? 0

  return (
    <Card className="mb-8">
      <CardContent className="py-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Your Progress</span>
          <span className="text-sm text-muted-foreground">{percentComplete}%</span>
        </div>
        <Progress value={percentComplete} className="h-2" />
        <p className="text-xs text-muted-foreground mt-2">
          {completedLessons} of {totalLessons} lessons completed
        </p>
      </CardContent>
    </Card>
  )
}

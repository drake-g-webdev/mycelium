"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ResourceViewer } from "@/components/course/resource-viewer"

interface Resource {
  id: string
  type: string
  title: string
  url: string
  content: string | null
  duration: number | null
  orderIndex: number
}

interface LessonActionsProps {
  lessonId: string
  resources: Resource[]
  description: string | null
  isCompleted: boolean
  isLoggedIn: boolean
}

export function LessonActions({
  lessonId,
  resources,
  description,
  isCompleted: initialCompleted,
  isLoggedIn,
}: LessonActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isCompleted, setIsCompleted] = useState(initialCompleted)

  const handleComplete = async () => {
    if (!isLoggedIn) {
      // Redirect to login
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lessonId,
          completed: !isCompleted,
        }),
      })

      if (response.ok) {
        setIsCompleted(!isCompleted)
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error("Failed to update progress:", error)
    }
  }

  return (
    <ResourceViewer
      resources={resources}
      description={description}
      onComplete={handleComplete}
      isCompleted={isCompleted}
    />
  )
}

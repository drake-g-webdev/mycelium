import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/progress?courseId=xxx - Get user's progress for a course
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const courseId = searchParams.get("courseId")

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      )
    }

    // Get all lessons for this course
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          include: {
            lessons: {
              select: { id: true },
            },
          },
        },
      },
    })

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Get all lesson IDs for this course
    const lessonIds = course.modules.flatMap((module) =>
      module.lessons.map((lesson) => lesson.id)
    )

    // Get user's progress for these lessons
    const progress = await prisma.progress.findMany({
      where: {
        userId: session.user.id,
        lessonId: { in: lessonIds },
      },
    })

    const totalLessons = lessonIds.length
    const completedLessons = progress.filter((p) => p.completed).length
    const totalTimeSpent = progress.reduce((acc, p) => acc + p.timeSpent, 0)

    // Create a map of lessonId -> progress
    const progressByLesson = progress.reduce(
      (acc, p) => {
        acc[p.lessonId] = {
          completed: p.completed,
          completedAt: p.completedAt,
          timeSpent: p.timeSpent,
          lastAccessedAt: p.lastAccessedAt,
        }
        return acc
      },
      {} as Record<string, object>
    )

    return NextResponse.json({
      courseId,
      totalLessons,
      completedLessons,
      percentComplete: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      totalTimeSpent,
      lessons: progressByLesson,
    })
  } catch (error) {
    console.error("Error fetching progress:", error)
    return NextResponse.json(
      { error: "Failed to fetch progress" },
      { status: 500 }
    )
  }
}

// POST /api/progress - Mark a lesson complete or update progress
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { lessonId, completed, timeSpent } = body

    if (!lessonId) {
      return NextResponse.json(
        { error: "lessonId is required" },
        { status: 400 }
      )
    }

    // Verify lesson exists
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
    })

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 })
    }

    // Upsert progress record
    const progress = await prisma.progress.upsert({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId,
        },
      },
      create: {
        userId: session.user.id,
        lessonId,
        completed: completed ?? false,
        completedAt: completed ? new Date() : null,
        timeSpent: timeSpent ?? 0,
        lastAccessedAt: new Date(),
      },
      update: {
        completed: completed ?? undefined,
        completedAt: completed ? new Date() : completed === false ? null : undefined,
        timeSpent: timeSpent !== undefined ? { increment: timeSpent } : undefined,
        lastAccessedAt: new Date(),
      },
    })

    return NextResponse.json(progress)
  } catch (error) {
    console.error("Error updating progress:", error)
    return NextResponse.json(
      { error: "Failed to update progress" },
      { status: 500 }
    )
  }
}

// DELETE /api/progress?lessonId=xxx - Remove progress for a lesson
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const lessonId = searchParams.get("lessonId")

    if (!lessonId) {
      return NextResponse.json(
        { error: "lessonId is required" },
        { status: 400 }
      )
    }

    await prisma.progress.deleteMany({
      where: {
        userId: session.user.id,
        lessonId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting progress:", error)
    return NextResponse.json(
      { error: "Failed to delete progress" },
      { status: 500 }
    )
  }
}

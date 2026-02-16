import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/notes?lessonId=xxx - Get notes for a lesson
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const lessonId = req.nextUrl.searchParams.get("lessonId")
  if (!lessonId) {
    return NextResponse.json({ error: "lessonId is required" }, { status: 400 })
  }

  const notes = await prisma.note.findMany({
    where: { userId: session.user.id, lessonId },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(notes)
}

// POST /api/notes - Create a note
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { lessonId, content, timestamp } = body

  if (!lessonId || typeof lessonId !== "string") {
    return NextResponse.json({ error: "lessonId is required" }, { status: 400 })
  }

  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 })
  }

  // Verify lesson exists
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } })
  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 })
  }

  const note = await prisma.note.create({
    data: {
      userId: session.user.id,
      lessonId,
      content: content.trim(),
      timestamp: typeof timestamp === "number" ? timestamp : null,
    },
  })

  return NextResponse.json(note, { status: 201 })
}

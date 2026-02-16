import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { nanoid } from "nanoid"

// GET /api/quizzes - Get quizzes for a lesson
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const lessonId = searchParams.get("lessonId")

    if (!lessonId) {
      return NextResponse.json(
        { error: "lessonId is required" },
        { status: 400 }
      )
    }

    const quizzes = await prisma.quiz.findMany({
      where: { lessonId },
      include: {
        _count: {
          select: { attempts: true },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(
      quizzes.map((quiz) => ({
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timeLimit: quiz.timeLimit,
        passingScore: quiz.passingScore,
        isAIGenerated: quiz.isAIGenerated,
        questionCount: JSON.parse(quiz.questions).length,
        totalAttempts: quiz._count.attempts,
        createdAt: quiz.createdAt,
      }))
    )
  } catch (error) {
    console.error("Error fetching quizzes:", error)
    return NextResponse.json(
      { error: "Failed to fetch quizzes" },
      { status: 500 }
    )
  }
}

// POST /api/quizzes - Create a quiz manually
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { lessonId, title, description, passingScore, questions } = body

    if (!lessonId || typeof lessonId !== "string") {
      return NextResponse.json({ error: "lessonId is required" }, { status: 400 })
    }

    if (!title || typeof title !== "string" || title.trim().length < 2) {
      return NextResponse.json({ error: "Title must be at least 2 characters" }, { status: 400 })
    }

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: "At least one question is required" }, { status: 400 })
    }

    // Verify lesson exists and user is the course creator
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: true } } },
    })

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 })
    }

    if (lesson.module.course.creatorId !== session.user.id) {
      return NextResponse.json({ error: "Only the course creator can add quizzes" }, { status: 403 })
    }

    // Validate each question
    for (const q of questions) {
      if (!q.question || typeof q.question !== "string" || q.question.trim().length === 0) {
        return NextResponse.json({ error: "Each question must have question text" }, { status: 400 })
      }
      if (!q.options || !Array.isArray(q.options) || q.options.length < 2) {
        return NextResponse.json({ error: "Each question needs at least 2 options" }, { status: 400 })
      }
      if (typeof q.correctAnswer !== "number" || q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
        return NextResponse.json({ error: "Each question needs a valid correct answer" }, { status: 400 })
      }
    }

    // Format questions with IDs
    const formattedQuestions = questions.map((q: {
      question: string
      options: string[]
      correctAnswer: number
      explanation?: string
    }) => ({
      id: nanoid(),
      question: q.question.trim(),
      options: q.options.map((o: string) => o.trim()),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation?.trim() || "",
    }))

    const quiz = await prisma.quiz.create({
      data: {
        lessonId,
        title: title.trim(),
        description: description?.trim() || null,
        questions: JSON.stringify(formattedQuestions),
        passingScore: typeof passingScore === "number" ? passingScore : 70,
        isAIGenerated: false,
      },
    })

    return NextResponse.json({ id: quiz.id }, { status: 201 })
  } catch (error) {
    console.error("Error creating quiz:", error)
    return NextResponse.json({ error: "Failed to create quiz" }, { status: 500 })
  }
}

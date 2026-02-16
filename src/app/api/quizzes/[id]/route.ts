import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/quizzes/[id] - Get quiz details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        lesson: {
          include: {
            module: {
              include: {
                course: {
                  select: {
                    id: true,
                    title: true,
                    courseNumber: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: { attempts: true },
        },
      },
    })

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 })
    }

    // Parse questions
    const questions = JSON.parse(quiz.questions)

    // Get user's best attempt if logged in
    let bestAttempt = null
    if (session?.user?.id) {
      bestAttempt = await prisma.quizAttempt.findFirst({
        where: {
          quizId: id,
          userId: session.user.id,
        },
        orderBy: { score: "desc" },
      })
    }

    // For quiz taking, don't include correct answers
    const questionsForUser = questions.map((q: {
      id: string
      question: string
      options: string[]
      correctAnswer: number
      explanation: string
    }) => ({
      id: q.id,
      question: q.question,
      options: q.options,
    }))

    return NextResponse.json({
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      timeLimit: quiz.timeLimit,
      passingScore: quiz.passingScore,
      isAIGenerated: quiz.isAIGenerated,
      questions: questionsForUser,
      questionCount: questions.length,
      totalAttempts: quiz._count.attempts,
      lesson: quiz.lesson,
      bestAttempt: bestAttempt
        ? {
            score: bestAttempt.score,
            completedAt: bestAttempt.completedAt,
          }
        : null,
    })
  } catch (error) {
    console.error("Error fetching quiz:", error)
    return NextResponse.json(
      { error: "Failed to fetch quiz" },
      { status: 500 }
    )
  }
}

// POST /api/quizzes/[id] - Submit quiz attempt
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { answers, timeSpent } = body

    if (!answers || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: "Answers are required" },
        { status: 400 }
      )
    }

    // Get quiz
    const quiz = await prisma.quiz.findUnique({
      where: { id },
    })

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 })
    }

    // Parse questions and calculate score
    const questions = JSON.parse(quiz.questions)
    let correctCount = 0
    const results = questions.map((q: {
      id: string
      question: string
      options: string[]
      correctAnswer: number
      explanation: string
    }, index: number) => {
      const userAnswer = answers[index]
      const isCorrect = userAnswer === q.correctAnswer
      if (isCorrect) correctCount++

      return {
        questionId: q.id,
        question: q.question,
        options: q.options,
        userAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      }
    })

    const score = (correctCount / questions.length) * 100
    const passed = score >= quiz.passingScore

    // Save attempt
    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: session.user.id,
        quizId: id,
        score,
        answers: JSON.stringify(answers),
        timeSpent: timeSpent ?? null,
      },
    })

    return NextResponse.json({
      attemptId: attempt.id,
      score,
      passed,
      passingScore: quiz.passingScore,
      correctCount,
      totalQuestions: questions.length,
      results,
    })
  } catch (error) {
    console.error("Error submitting quiz:", error)
    return NextResponse.json(
      { error: "Failed to submit quiz" },
      { status: 500 }
    )
  }
}

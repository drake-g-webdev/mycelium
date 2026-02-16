import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import OpenAI from "openai"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
})

interface Question {
  id: string
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

// POST /api/quizzes/generate - Generate a quiz for a lesson using AI
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "AI quiz generation is not configured" },
        { status: 503 }
      )
    }

    const body = await req.json()
    const { lessonId, numQuestions = 5 } = body

    if (!lessonId) {
      return NextResponse.json(
        { error: "lessonId is required" },
        { status: 400 }
      )
    }

    // Get lesson details
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        resources: true,
        module: {
          include: {
            course: true,
          },
        },
      },
    })

    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 })
    }

    // Build context from lesson
    const context = `
Course: ${lesson.module.course.title} (${lesson.module.course.courseNumber})
Module: ${lesson.module.title}
Lesson: ${lesson.title}
${lesson.description ? `Description: ${lesson.description}` : ""}

Resources:
${lesson.resources.map((r) => `- ${r.title} (${r.type})`).join("\n")}
    `.trim()

    // Generate quiz using OpenAI
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert educator creating quizzes for MIT OpenCourseWare lessons. Always respond with valid JSON only, no markdown or other formatting.",
        },
        {
          role: "user",
          content: `Generate ${numQuestions} multiple-choice questions based on the following lesson:

${context}

Requirements:
- Questions should test understanding of key concepts from this lesson
- Each question should have 4 options (A, B, C, D)
- Include a brief explanation for the correct answer
- Difficulty should be appropriate for a university-level course

Return your response as a JSON array with this exact format:
[
  {
    "id": "q1",
    "question": "The question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct"
  }
]

Return ONLY the JSON array, no other text or markdown.`,
        },
      ],
      temperature: 0.7,
    })

    // Parse the response
    const responseText = completion.choices[0]?.message?.content || ""

    let questions: Question[]
    try {
      // Clean up response in case it has markdown code blocks
      const cleanedResponse = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim()
      questions = JSON.parse(cleanedResponse)
    } catch {
      console.error("Failed to parse response:", responseText)
      return NextResponse.json(
        { error: "Failed to parse AI response" },
        { status: 500 }
      )
    }

    // Save quiz to database
    const quiz = await prisma.quiz.create({
      data: {
        lessonId,
        title: `${lesson.title} Quiz`,
        description: `AI-generated quiz for ${lesson.title}`,
        questions: JSON.stringify(questions),
        isAIGenerated: true,
        passingScore: 70,
      },
    })

    return NextResponse.json({
      id: quiz.id,
      title: quiz.title,
      questions,
      questionCount: questions.length,
    })
  } catch (error) {
    console.error("Error generating quiz:", error)
    return NextResponse.json(
      { error: "Failed to generate quiz" },
      { status: 500 }
    )
  }
}

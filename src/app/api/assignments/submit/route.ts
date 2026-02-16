import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// POST - Submit or update an assignment submission
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const { resourceId, content, submissionUrl } = body

  if (!resourceId) {
    return NextResponse.json({ error: "resourceId is required" }, { status: 400 })
  }

  // Verify the resource exists and is an ASSIGNMENT type
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
  })

  if (!resource || resource.type !== "ASSIGNMENT") {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 })
  }

  // Upsert the submission (one per user per assignment)
  const submission = await prisma.assignmentSubmission.upsert({
    where: {
      userId_resourceId: {
        userId: session.user.id,
        resourceId,
      },
    },
    update: {
      content: content || null,
      submissionUrl: submissionUrl || null,
      completedAt: new Date(),
    },
    create: {
      userId: session.user.id,
      resourceId,
      content: content || null,
      submissionUrl: submissionUrl || null,
    },
  })

  return NextResponse.json(submission)
}

// GET - Get current user's submission for an assignment
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const resourceId = req.nextUrl.searchParams.get("resourceId")
  if (!resourceId) {
    return NextResponse.json({ error: "resourceId is required" }, { status: 400 })
  }

  const submission = await prisma.assignmentSubmission.findUnique({
    where: {
      userId_resourceId: {
        userId: session.user.id,
        resourceId,
      },
    },
  })

  return NextResponse.json(submission)
}

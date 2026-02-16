import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { nanoid } from "nanoid"

// GET /api/colonies - Get user's colonies or all public colonies
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const { searchParams } = new URL(req.url)
    const courseId = searchParams.get("courseId")
    const myColonies = searchParams.get("my") === "true"

    if (myColonies && !session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const where = myColonies
      ? {
          members: {
            some: { userId: session!.user.id },
          },
          ...(courseId ? { courseId } : {}),
        }
      : {
          isPrivate: false,
          ...(courseId ? { courseId } : {}),
        }

    const colonies = await prisma.colony.findMany({
      where,
      include: {
        course: {
          select: {
            id: true,
            title: true,
            courseNumber: true,
          },
        },
        _count: {
          select: {
            members: true,
          },
        },
        members: session?.user?.id
          ? {
              where: { userId: session.user.id },
              select: { role: true },
            }
          : false,
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(
      colonies.map((colony) => ({
        ...colony,
        memberCount: colony._count.members,
        userRole: colony.members?.[0]?.role ?? null,
        _count: undefined,
        members: undefined,
      }))
    )
  } catch (error) {
    console.error("Error fetching colonies:", error)
    return NextResponse.json(
      { error: "Failed to fetch colonies" },
      { status: 500 }
    )
  }
}

// POST /api/colonies - Create a new colony
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { name, description, courseId, isPrivate } = body

    if (!name || !courseId) {
      return NextResponse.json(
        { error: "Name and courseId are required" },
        { status: 400 }
      )
    }

    // Verify course exists
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    })

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Generate unique invite code
    const inviteCode = nanoid(8)

    // Create colony with the user as admin
    const colony = await prisma.colony.create({
      data: {
        name,
        description,
        courseId,
        isPrivate: isPrivate ?? true,
        inviteCode,
        members: {
          create: {
            userId: session.user.id,
            role: "ADMIN",
          },
        },
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            courseNumber: true,
          },
        },
        _count: {
          select: { members: true },
        },
      },
    })

    return NextResponse.json({
      ...colony,
      memberCount: colony._count.members,
      _count: undefined,
    })
  } catch (error) {
    console.error("Error creating colony:", error)
    return NextResponse.json(
      { error: "Failed to create colony" },
      { status: 500 }
    )
  }
}

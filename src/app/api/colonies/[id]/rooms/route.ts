import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/colonies/[id]/rooms - List audio rooms for a colony
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: colonyId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify membership
    const membership = await prisma.colonyMember.findUnique({
      where: { userId_colonyId: { userId: session.user.id, colonyId } },
    })
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this colony" }, { status: 403 })
    }

    const rooms = await prisma.audioRoom.findMany({
      where: { colonyId },
      include: {
        creator: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
      orderBy: [{ isLive: "desc" }, { scheduledFor: "asc" }, { createdAt: "desc" }],
    })

    return NextResponse.json(rooms)
  } catch (error) {
    console.error("Error fetching rooms:", error)
    return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
  }
}

// POST /api/colonies/[id]/rooms - Create a new audio room
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: colonyId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify membership
    const membership = await prisma.colonyMember.findUnique({
      where: { userId_colonyId: { userId: session.user.id, colonyId } },
    })
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this colony" }, { status: 403 })
    }

    const body = await req.json()
    const { title, type, description, scheduledFor } = body

    if (!title || typeof title !== "string" || title.trim().length < 2) {
      return NextResponse.json({ error: "Title must be at least 2 characters" }, { status: 400 })
    }

    const validTypes = ["STUDY", "DISCUSSION", "OFFICE_HOURS", "GUEST"]
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Invalid room type" }, { status: 400 })
    }

    // If scheduledFor is provided, validate it's in the future
    let scheduledDate: Date | null = null
    if (scheduledFor) {
      scheduledDate = new Date(scheduledFor)
      if (isNaN(scheduledDate.getTime())) {
        return NextResponse.json({ error: "Invalid scheduled date" }, { status: 400 })
      }
    }

    // If no scheduled date, room goes live immediately
    const isLive = !scheduledDate

    const room = await prisma.audioRoom.create({
      data: {
        colonyId,
        creatorId: session.user.id,
        title: title.trim(),
        type,
        description: description?.trim() || null,
        scheduledFor: scheduledDate,
        isLive,
      },
      include: {
        creator: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    })

    return NextResponse.json(room, { status: 201 })
  } catch (error) {
    console.error("Error creating room:", error)
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/colonies/[id] - Get colony details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)

    const colony = await prisma.colony.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            courseNumber: true,
            department: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { joinedAt: "asc" },
        },
        audioRooms: {
          where: { isLive: true },
        },
      },
    })

    if (!colony) {
      return NextResponse.json({ error: "Colony not found" }, { status: 404 })
    }

    // Check if user is a member
    const userMembership = session?.user?.id
      ? colony.members.find((m) => m.user.id === session.user.id)
      : null

    // If colony is private and user is not a member, don't show details
    if (colony.isPrivate && !userMembership) {
      return NextResponse.json(
        { error: "This colony is private" },
        { status: 403 }
      )
    }

    return NextResponse.json({
      ...colony,
      userRole: userMembership?.role ?? null,
      isMember: !!userMembership,
    })
  } catch (error) {
    console.error("Error fetching colony:", error)
    return NextResponse.json(
      { error: "Failed to fetch colony" },
      { status: 500 }
    )
  }
}

// PATCH /api/colonies/[id] - Update colony settings
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is an admin
    const membership = await prisma.colonyMember.findUnique({
      where: {
        userId_colonyId: {
          userId: session.user.id,
          colonyId: id,
        },
      },
    })

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can update colony settings" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { name, description, isPrivate } = body

    const colony = await prisma.colony.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(isPrivate !== undefined && { isPrivate }),
      },
    })

    return NextResponse.json(colony)
  } catch (error) {
    console.error("Error updating colony:", error)
    return NextResponse.json(
      { error: "Failed to update colony" },
      { status: 500 }
    )
  }
}

// DELETE /api/colonies/[id] - Delete colony
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is an admin
    const membership = await prisma.colonyMember.findUnique({
      where: {
        userId_colonyId: {
          userId: session.user.id,
          colonyId: id,
        },
      },
    })

    if (!membership || membership.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can delete a colony" },
        { status: 403 }
      )
    }

    await prisma.colony.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting colony:", error)
    return NextResponse.json(
      { error: "Failed to delete colony" },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// DELETE /api/colonies/[id]/members - Leave colony or remove member
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: colonyId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const targetUserId = searchParams.get("userId") || session.user.id

    // Get user's membership
    const userMembership = await prisma.colonyMember.findUnique({
      where: {
        userId_colonyId: {
          userId: session.user.id,
          colonyId,
        },
      },
    })

    if (!userMembership) {
      return NextResponse.json(
        { error: "You are not a member of this colony" },
        { status: 403 }
      )
    }

    // If removing someone else, must be admin
    if (targetUserId !== session.user.id && userMembership.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can remove members" },
        { status: 403 }
      )
    }

    // Check if target is an admin and there are other admins
    if (targetUserId === session.user.id && userMembership.role === "ADMIN") {
      const adminCount = await prisma.colonyMember.count({
        where: {
          colonyId,
          role: "ADMIN",
        },
      })

      if (adminCount === 1) {
        return NextResponse.json(
          { error: "Cannot leave as the only admin. Transfer ownership or delete the colony." },
          { status: 400 }
        )
      }
    }

    await prisma.colonyMember.delete({
      where: {
        userId_colonyId: {
          userId: targetUserId,
          colonyId,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error removing member:", error)
    return NextResponse.json(
      { error: "Failed to remove member" },
      { status: 500 }
    )
  }
}

// PATCH /api/colonies/[id]/members - Update member role
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: colonyId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is an admin
    const userMembership = await prisma.colonyMember.findUnique({
      where: {
        userId_colonyId: {
          userId: session.user.id,
          colonyId,
        },
      },
    })

    if (!userMembership || userMembership.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can change member roles" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { userId, role } = body

    if (!userId || !role) {
      return NextResponse.json(
        { error: "userId and role are required" },
        { status: 400 }
      )
    }

    if (!["ADMIN", "MEMBER"].includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      )
    }

    const updatedMember = await prisma.colonyMember.update({
      where: {
        userId_colonyId: {
          userId,
          colonyId,
        },
      },
      data: { role },
    })

    return NextResponse.json(updatedMember)
  } catch (error) {
    console.error("Error updating member role:", error)
    return NextResponse.json(
      { error: "Failed to update member role" },
      { status: 500 }
    )
  }
}

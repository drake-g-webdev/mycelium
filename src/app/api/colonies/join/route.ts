import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// POST /api/colonies/join - Join a colony via invite code
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { inviteCode } = body

    if (!inviteCode) {
      return NextResponse.json(
        { error: "Invite code is required" },
        { status: 400 }
      )
    }

    // Find colony by invite code
    const colony = await prisma.colony.findUnique({
      where: { inviteCode },
      include: {
        _count: {
          select: { members: true },
        },
      },
    })

    if (!colony) {
      return NextResponse.json(
        { error: "Invalid invite code" },
        { status: 404 }
      )
    }

    // Check if already a member
    const existingMembership = await prisma.colonyMember.findUnique({
      where: {
        userId_colonyId: {
          userId: session.user.id,
          colonyId: colony.id,
        },
      },
    })

    if (existingMembership) {
      return NextResponse.json(
        { error: "Already a member of this colony", colonyId: colony.id },
        { status: 400 }
      )
    }

    // Join the colony
    await prisma.colonyMember.create({
      data: {
        userId: session.user.id,
        colonyId: colony.id,
        role: "MEMBER",
      },
    })

    return NextResponse.json({
      success: true,
      colonyId: colony.id,
      colonyName: colony.name,
    })
  } catch (error) {
    console.error("Error joining colony:", error)
    return NextResponse.json(
      { error: "Failed to join colony" },
      { status: 500 }
    )
  }
}

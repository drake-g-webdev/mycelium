import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH /api/rooms/[id] - Update room (go live, end, update details)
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

    const room = await prisma.audioRoom.findUnique({
      where: { id },
      include: { colony: { include: { members: true } } },
    })

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    // Check user is a member of the colony
    const membership = room.colony.members.find((m) => m.userId === session.user.id)
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this colony" }, { status: 403 })
    }

    // Only creator or colony admin can modify the room
    const isCreator = room.creatorId === session.user.id
    const isAdmin = membership.role === "ADMIN"
    if (!isCreator && !isAdmin) {
      return NextResponse.json({ error: "Only the room creator or colony admin can modify this room" }, { status: 403 })
    }

    const body = await req.json()
    const { action, title, description, recordingUrl } = body

    if (action === "go_live") {
      if (room.endedAt) {
        return NextResponse.json({ error: "Cannot reopen an ended room" }, { status: 400 })
      }
      const updated = await prisma.audioRoom.update({
        where: { id },
        data: { isLive: true },
      })
      return NextResponse.json(updated)
    }

    if (action === "end") {
      const updated = await prisma.audioRoom.update({
        where: { id },
        data: { isLive: false, endedAt: new Date() },
      })
      return NextResponse.json(updated)
    }

    // General update (title, description, recordingUrl)
    const updated = await prisma.audioRoom.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(recordingUrl !== undefined && { recordingUrl: recordingUrl?.trim() || null }),
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("Error updating room:", error)
    return NextResponse.json({ error: "Failed to update room" }, { status: 500 })
  }
}

// DELETE /api/rooms/[id] - Delete a room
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

    const room = await prisma.audioRoom.findUnique({
      where: { id },
      include: { colony: { include: { members: true } } },
    })

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    const membership = room.colony.members.find((m) => m.userId === session.user.id)
    if (!membership) {
      return NextResponse.json({ error: "Not a member of this colony" }, { status: 403 })
    }

    const isCreator = room.creatorId === session.user.id
    const isAdmin = membership.role === "ADMIN"
    if (!isCreator && !isAdmin) {
      return NextResponse.json({ error: "Only the room creator or colony admin can delete this room" }, { status: 403 })
    }

    await prisma.audioRoom.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting room:", error)
    return NextResponse.json({ error: "Failed to delete room" }, { status: 500 })
  }
}

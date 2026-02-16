import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const reorderSchema = z.object({
  type: z.enum(["module", "lesson", "resource"]),
  items: z.array(
    z.object({
      id: z.string(),
      orderIndex: z.number().int().min(0),
    })
  ),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify ownership
    const course = await prisma.course.findUnique({
      where: { id },
      select: { creatorId: true, isCustom: true },
    })

    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 })
    if (!course.isCustom || course.creatorId !== session.user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 })
    }

    const body = await request.json()
    const parsed = reorderSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { type, items } = parsed.data

    // Batch update in a transaction
    await prisma.$transaction(
      items.map((item) => {
        switch (type) {
          case "module":
            return prisma.module.update({
              where: { id: item.id },
              data: { orderIndex: item.orderIndex },
            })
          case "lesson":
            return prisma.lesson.update({
              where: { id: item.id },
              data: { orderIndex: item.orderIndex },
            })
          case "resource":
            return prisma.resource.update({
              where: { id: item.id },
              data: { orderIndex: item.orderIndex },
            })
        }
      })
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error reordering:", error)
    return NextResponse.json({ error: "Failed to reorder" }, { status: 500 })
  }
}

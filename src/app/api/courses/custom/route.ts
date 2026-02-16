import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createCourseSchema } from "@/lib/validations/course"

// Create a custom course with full nested structure
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const parsed = createCourseSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { title, description, department, difficulty, imageUrl, modules, isPublished } = parsed.data

    const course = await prisma.course.create({
      data: {
        title,
        description,
        department: department || null,
        difficulty: difficulty || null,
        imageUrl: imageUrl || null,
        isCustom: true,
        creatorId: session.user.id,
        isPublished,
        modules: {
          create: modules.map((module) => ({
            title: module.title,
            description: module.description || null,
            orderIndex: module.orderIndex,
            lessons: {
              create: module.lessons.map((lesson) => ({
                title: lesson.title,
                description: lesson.description || null,
                orderIndex: lesson.orderIndex,
                resources: {
                  create: lesson.resources.map((resource) => ({
                    type: resource.type,
                    title: resource.title,
                    url: resource.url,
                    content: resource.content || null,
                    duration: resource.duration || null,
                    orderIndex: resource.orderIndex,
                  })),
                },
              })),
            },
          })),
        },
      },
      include: {
        modules: {
          include: {
            lessons: {
              include: {
                resources: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({ success: true, course }, { status: 201 })
  } catch (error) {
    console.error("Error creating custom course:", error)
    return NextResponse.json(
      { error: "Failed to create course" },
      { status: 500 }
    )
  }
}

// List current user's custom courses
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    const where: Record<string, unknown> = {
      creatorId: session.user.id,
      isCustom: true,
    }

    if (status === "published") where.isPublished = true
    if (status === "draft") where.isPublished = false

    const courses = await prisma.course.findMany({
      where,
      include: {
        modules: {
          include: {
            lessons: {
              include: {
                resources: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    })

    return NextResponse.json(courses)
  } catch (error) {
    console.error("Error listing custom courses:", error)
    return NextResponse.json(
      { error: "Failed to list courses" },
      { status: 500 }
    )
  }
}

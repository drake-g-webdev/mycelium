import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { updateCourseSchema } from "@/lib/validations/course"

async function assertCourseOwner(courseId: string, userId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { creatorId: true, isCustom: true },
  })

  if (!course) return { error: "Course not found", status: 404 }
  if (!course.isCustom) return { error: "Cannot modify OCW courses", status: 403 }
  if (course.creatorId !== userId) return { error: "Not authorized", status: 403 }
  return null
}

// Get a single custom course for editing
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const authError = await assertCourseOwner(id, session.user.id)
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status })
    }

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              orderBy: { orderIndex: "asc" },
              include: {
                resources: {
                  orderBy: { orderIndex: "asc" },
                },
              },
            },
          },
        },
      },
    })

    return NextResponse.json(course)
  } catch (error) {
    console.error("Error fetching custom course:", error)
    return NextResponse.json({ error: "Failed to fetch course" }, { status: 500 })
  }
}

// Update a custom course (full replace of structure)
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
    const authError = await assertCourseOwner(id, session.user.id)
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status })
    }

    const body = await request.json()
    const parsed = updateCourseSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { modules, ...courseData } = parsed.data

    // If modules are provided, do a full replace of the course structure
    if (modules) {
      // Delete all existing modules (cascades to lessons and resources)
      await prisma.module.deleteMany({ where: { courseId: id } })

      // Update course metadata and recreate structure
      const course = await prisma.course.update({
        where: { id },
        data: {
          ...courseData,
          department: courseData.department || null,
          difficulty: courseData.difficulty || null,
          imageUrl: courseData.imageUrl || null,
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

      return NextResponse.json({ success: true, course })
    }

    // Metadata-only update (no modules)
    const course = await prisma.course.update({
      where: { id },
      data: {
        ...courseData,
        department: courseData.department || null,
        difficulty: courseData.difficulty || null,
        imageUrl: courseData.imageUrl || null,
      },
    })

    return NextResponse.json({ success: true, course })
  } catch (error) {
    console.error("Error updating custom course:", error)
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 })
  }
}

// Delete a custom course
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const authError = await assertCourseOwner(id, session.user.id)
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status })
    }

    await prisma.course.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Course deleted" })
  } catch (error) {
    console.error("Error deleting custom course:", error)
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 })
  }
}

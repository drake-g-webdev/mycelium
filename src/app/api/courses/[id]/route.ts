import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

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
                _count: {
                  select: {
                    quizzes: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            colonies: true,
          },
        },
      },
    })

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Draft courses are only visible to their creator
    if (course.isCustom && !course.isPublished) {
      const session = await getServerSession(authOptions)
      if (course.creatorId !== session?.user?.id) {
        return NextResponse.json({ error: "Course not found" }, { status: 404 })
      }
    }

    // Calculate total duration
    let totalDuration = 0
    let totalLessons = 0

    course.modules.forEach((module) => {
      totalLessons += module.lessons.length
      module.lessons.forEach((lesson) => {
        lesson.resources.forEach((resource) => {
          if (resource.duration) {
            totalDuration += resource.duration
          }
        })
      })
    })

    return NextResponse.json({
      ...course,
      totalDuration,
      totalLessons,
      totalModules: course.modules.length,
      colonyCount: course._count.colonies,
    })
  } catch (error) {
    console.error("Error fetching course:", error)
    return NextResponse.json(
      { error: "Failed to fetch course" },
      { status: 500 }
    )
  }
}

// DELETE /api/courses/[id] - Delete a course and all its content
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Check if course exists
    const course = await prisma.course.findUnique({
      where: { id },
    })

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Delete in order due to foreign key constraints
    // Resources -> Lessons -> Modules -> Course
    await prisma.$transaction(async (tx) => {
      // Delete all resources for lessons in this course
      await tx.resource.deleteMany({
        where: {
          lesson: {
            module: {
              courseId: id,
            },
          },
        },
      })

      // Delete all quizzes for lessons in this course
      await tx.quiz.deleteMany({
        where: {
          lesson: {
            module: {
              courseId: id,
            },
          },
        },
      })

      // Delete all progress for lessons in this course
      await tx.progress.deleteMany({
        where: {
          lesson: {
            module: {
              courseId: id,
            },
          },
        },
      })

      // Delete all lessons in this course
      await tx.lesson.deleteMany({
        where: {
          module: {
            courseId: id,
          },
        },
      })

      // Delete all modules in this course
      await tx.module.deleteMany({
        where: {
          courseId: id,
        },
      })

      // Delete the course
      await tx.course.delete({
        where: { id },
      })
    })

    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    console.error("Error deleting course:", error)
    return NextResponse.json(
      { error: "Failed to delete course" },
      { status: 500 }
    )
  }
}

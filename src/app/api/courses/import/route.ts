import { NextResponse } from "next/server"
import { parseCourseFolder, buildCourseStructure } from "@/lib/ocw-parser"
import { prisma } from "@/lib/prisma"

// Delete an imported course by ocwId
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const ocwId = searchParams.get("ocwId")

    if (!ocwId) {
      return NextResponse.json(
        { error: "ocwId is required" },
        { status: 400 }
      )
    }

    const course = await prisma.course.findUnique({
      where: { ocwId },
    })

    if (!course) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      )
    }

    // Delete the course (cascades to modules, lessons, resources)
    await prisma.course.delete({
      where: { ocwId },
    })

    return NextResponse.json({
      success: true,
      message: `Course "${course.title}" deleted successfully`,
    })
  } catch (error) {
    console.error("Error deleting course:", error)
    return NextResponse.json(
      { error: "Failed to delete course" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const { folderPath } = await request.json()

    if (!folderPath) {
      return NextResponse.json(
        { error: "Folder path is required" },
        { status: 400 }
      )
    }

    // Parse the course folder
    const parsed = parseCourseFolder(folderPath)
    if (!parsed) {
      return NextResponse.json(
        { error: "Failed to parse course folder" },
        { status: 400 }
      )
    }

    // Build the course structure
    const structure = buildCourseStructure(parsed)

    // Check if course already exists
    const existingCourse = await prisma.course.findUnique({
      where: { ocwId: structure.id },
    })

    if (existingCourse) {
      return NextResponse.json(
        { error: "Course already imported", courseId: existingCourse.id },
        { status: 409 }
      )
    }

    // Create the course with all nested data
    const course = await prisma.course.create({
      data: {
        ocwId: structure.id,
        title: structure.title,
        description: structure.description,
        department: structure.department,
        courseNumber: structure.courseNumber,
        imageUrl: structure.imageUrl,
        sourceUrl: structure.sourceUrl,
        difficulty: structure.level,
        modules: {
          create: structure.modules.map((module) => ({
            title: module.title,
            description: module.description,
            orderIndex: module.orderIndex,
            lessons: {
              create: module.lessons.map((lesson) => ({
                title: lesson.title,
                description: lesson.description,
                orderIndex: lesson.orderIndex,
                resources: {
                  create: lesson.resources.map((resource) => ({
                    type: resource.type,
                    title: resource.title,
                    url: resource.url,
                    content: resource.content,
                    duration: resource.duration,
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

    return NextResponse.json({
      success: true,
      course: {
        id: course.id,
        ocwId: course.ocwId,
        title: course.title,
        modulesCount: course.modules.length,
        lessonsCount: course.modules.reduce(
          (acc, m) => acc + m.lessons.length,
          0
        ),
        resourcesCount: course.modules.reduce(
          (acc, m) =>
            acc + m.lessons.reduce((lacc, l) => lacc + l.resources.length, 0),
          0
        ),
      },
    })
  } catch (error) {
    console.error("Error importing course:", error)
    return NextResponse.json(
      { error: "Failed to import course" },
      { status: 500 }
    )
  }
}

// Bulk import endpoint
export async function PUT(request: Request) {
  try {
    const { folderPaths } = await request.json()

    if (!folderPaths || !Array.isArray(folderPaths)) {
      return NextResponse.json(
        { error: "Array of folder paths is required" },
        { status: 400 }
      )
    }

    const results: Array<{
      folderPath: string
      success: boolean
      courseId?: string
      error?: string
    }> = []

    for (const folderPath of folderPaths) {
      try {
        const parsed = parseCourseFolder(folderPath)
        if (!parsed) {
          results.push({
            folderPath,
            success: false,
            error: "Failed to parse course folder",
          })
          continue
        }

        const structure = buildCourseStructure(parsed)

        // Check if already exists
        const existing = await prisma.course.findUnique({
          where: { ocwId: structure.id },
        })

        if (existing) {
          results.push({
            folderPath,
            success: false,
            error: "Course already imported",
            courseId: existing.id,
          })
          continue
        }

        // Create course
        const course = await prisma.course.create({
          data: {
            ocwId: structure.id,
            title: structure.title,
            description: structure.description,
            department: structure.department,
            courseNumber: structure.courseNumber,
            imageUrl: structure.imageUrl,
            sourceUrl: structure.sourceUrl,
            difficulty: structure.level,
            modules: {
              create: structure.modules.map((module) => ({
                title: module.title,
                description: module.description,
                orderIndex: module.orderIndex,
                lessons: {
                  create: module.lessons.map((lesson) => ({
                    title: lesson.title,
                    description: lesson.description,
                    orderIndex: lesson.orderIndex,
                    resources: {
                      create: lesson.resources.map((resource) => ({
                        type: resource.type,
                        title: resource.title,
                        url: resource.url,
                        content: resource.content,
                        duration: resource.duration,
                        orderIndex: resource.orderIndex,
                      })),
                    },
                  })),
                },
              })),
            },
          },
        })

        results.push({
          folderPath,
          success: true,
          courseId: course.id,
        })
      } catch (err) {
        results.push({
          folderPath,
          success: false,
          error: err instanceof Error ? err.message : "Unknown error",
        })
      }
    }

    return NextResponse.json({
      results,
      imported: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
    })
  } catch (error) {
    console.error("Error bulk importing courses:", error)
    return NextResponse.json(
      { error: "Failed to bulk import courses" },
      { status: 500 }
    )
  }
}

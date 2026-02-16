import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const search = searchParams.get("search") || ""
    const department = searchParams.get("department") || ""
    const difficulty = searchParams.get("difficulty") || ""

    const courses = await prisma.course.findMany({
      where: {
        AND: [
          // Only show OCW courses and published custom courses
          {
            OR: [
              { isCustom: false },
              { isCustom: true, isPublished: true },
            ],
          },
          search
            ? {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                  { courseNumber: { contains: search } },
                ],
              }
            : {},
          department ? { department: { contains: department } } : {},
          difficulty ? { difficulty } : {},
        ],
      },
      include: {
        modules: {
          include: {
            lessons: true,
          },
        },
        _count: {
          select: {
            colonies: true,
          },
        },
      },
      orderBy: {
        title: "asc",
      },
    })

    // Transform to include computed fields
    const coursesWithStats = courses.map((course) => {
      const totalLessons = course.modules.reduce(
        (acc, module) => acc + module.lessons.length,
        0
      )
      const totalModules = course.modules.length

      return {
        id: course.id,
        ocwId: course.ocwId,
        title: course.title,
        description: course.description,
        department: course.department,
        courseNumber: course.courseNumber,
        imageUrl: course.imageUrl,
        sourceUrl: course.sourceUrl,
        difficulty: course.difficulty,
        totalModules,
        totalLessons,
        colonyCount: course._count.colonies,
      }
    })

    return NextResponse.json(coursesWithStats)
  } catch (error) {
    console.error("Error fetching courses:", error)
    return NextResponse.json(
      { error: "Failed to fetch courses" },
      { status: 500 }
    )
  }
}

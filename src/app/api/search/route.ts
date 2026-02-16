import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/search?q=term - Search across courses, lessons, and colonies
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim()

  if (!q || q.length < 2) {
    return NextResponse.json({ courses: [], lessons: [], colonies: [] })
  }

  const searchTerm = `%${q}%`

  // Only show published custom courses (and all OCW courses)
  const publishedFilter = {
    OR: [
      { isCustom: false },
      { isCustom: true, isPublished: true },
    ],
  }

  const [courses, lessons, colonies] = await Promise.all([
    // Search courses by title, courseNumber, department, description
    prisma.course.findMany({
      where: {
        AND: [
          publishedFilter,
          {
            OR: [
              { title: { contains: q } },
              { courseNumber: { contains: q } },
              { department: { contains: q } },
              { description: { contains: q } },
            ],
          },
        ],
      },
      select: {
        id: true,
        title: true,
        courseNumber: true,
        department: true,
      },
      take: 5,
    }),

    // Search lessons by title or description (only from published courses)
    prisma.lesson.findMany({
      where: {
        AND: [
          {
            module: {
              course: publishedFilter,
            },
          },
          {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
            ],
          },
        ],
      },
      select: {
        id: true,
        title: true,
        module: {
          select: {
            course: {
              select: { id: true, title: true },
            },
          },
        },
      },
      take: 5,
    }),

    // Search colonies by name or description
    prisma.colony.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { description: { contains: q } },
        ],
      },
      select: {
        id: true,
        name: true,
        isPrivate: true,
        course: {
          select: { title: true },
        },
      },
      take: 5,
    }),
  ])

  return NextResponse.json({ courses, lessons, colonies })
}

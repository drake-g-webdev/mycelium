import { NextResponse } from "next/server"
import { getCourseCatalogue, parseCourseFolder, buildCourseStructure } from "@/lib/ocw-parser"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const detailed = searchParams.get("detailed") === "true"

    // Get all available course folders
    const catalogue = getCourseCatalogue()

    // Check which courses are already imported
    const importedCourses = await prisma.course.findMany({
      select: { ocwId: true },
    })
    const importedIds = new Set(importedCourses.map((c) => c.ocwId))

    // Build response with import status
    const coursesWithStatus = catalogue.map((course) => {
      // Generate a consistent ID from folder path
      const parsed = parseCourseFolder(course.folderPath)
      const siteUid = parsed?.metadata.site_uid || course.folderPath

      return {
        id: siteUid,
        folderPath: course.folderPath,
        title: course.title,
        courseNumber: course.courseNumber,
        department: course.department,
        term: course.term,
        year: course.year,
        level: course.level,
        topics: course.topics.flat(),
        isImported: importedIds.has(siteUid),
      }
    })

    // If detailed view requested, include full course structure
    if (detailed) {
      const detailedCourses = coursesWithStatus.map((course) => {
        const parsed = parseCourseFolder(course.folderPath)
        if (!parsed) return { ...course, structure: null }

        const structure = buildCourseStructure(parsed)
        return {
          ...course,
          structure,
        }
      })

      return NextResponse.json({
        courses: detailedCourses,
        total: detailedCourses.length,
        imported: detailedCourses.filter((c) => c.isImported).length,
      })
    }

    return NextResponse.json({
      courses: coursesWithStatus,
      total: coursesWithStatus.length,
      imported: coursesWithStatus.filter((c) => c.isImported).length,
    })
  } catch (error) {
    console.error("Error fetching course catalogue:", error)
    return NextResponse.json(
      { error: "Failed to fetch course catalogue" },
      { status: 500 }
    )
  }
}

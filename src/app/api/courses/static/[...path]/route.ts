import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

const COURSES_DIR = path.join(process.cwd(), "courses")

// MIME type mapping
const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".txt": "text/plain",
  ".html": "text/html",
  ".json": "application/json",
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await params

    if (!pathSegments || pathSegments.length < 2) {
      return NextResponse.json(
        { error: "Invalid path" },
        { status: 400 }
      )
    }

    // First segment is the site_uid (course identifier)
    const siteUid = decodeURIComponent(pathSegments[0])
    const filePath = pathSegments.slice(1).map(decodeURIComponent).join("/")

    // Find the course folder by site_uid
    const courseFolder = findCourseFolderBySiteUid(siteUid)

    if (!courseFolder) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      )
    }

    // Construct full file path
    const fullPath = path.join(courseFolder, filePath)

    // Security: Ensure the path doesn't escape the courses directory
    const resolvedPath = path.resolve(fullPath)
    const resolvedCoursesDir = path.resolve(COURSES_DIR)

    if (!resolvedPath.startsWith(resolvedCoursesDir)) {
      return NextResponse.json(
        { error: "Invalid path" },
        { status: 403 }
      )
    }

    // Check if file exists
    if (!fs.existsSync(resolvedPath)) {
      return NextResponse.json(
        { error: "File not found" },
        { status: 404 }
      )
    }

    // Read file
    const fileBuffer = fs.readFileSync(resolvedPath)
    const ext = path.extname(resolvedPath).toLowerCase()
    const contentType = MIME_TYPES[ext] || "application/octet-stream"

    // Return file with appropriate headers
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": fileBuffer.length.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })
  } catch (error) {
    console.error("Error serving static file:", error)
    return NextResponse.json(
      { error: "Failed to serve file" },
      { status: 500 }
    )
  }
}

function findCourseFolderBySiteUid(siteUid: string): string | null {
  function scanDirectory(dir: string): string | null {
    if (!fs.existsSync(dir)) return null

    const entries = fs.readdirSync(dir, { withFileTypes: true })

    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        const fullPath = path.join(dir, entry.name)
        const dataJsonPath = path.join(fullPath, "data.json")

        if (fs.existsSync(dataJsonPath)) {
          try {
            const data = JSON.parse(fs.readFileSync(dataJsonPath, "utf-8"))
            if (data.site_uid === siteUid) {
              return fullPath
            }
          } catch {
            // Not a valid course, continue scanning subdirs
          }
        }

        // Recursively scan subdirectories
        const result = scanDirectory(fullPath)
        if (result) return result
      }
    }

    return null
  }

  return scanDirectory(COURSES_DIR)
}

import fs from "fs"
import path from "path"

export interface OCWCourseMetadata {
  course_title: string
  course_description: string
  course_description_html?: string
  site_uid: string
  legacy_uid?: string
  instructors?: Array<{
    first_name: string
    last_name: string
    middle_initial?: string
    salutation?: string
    title: string
  }>
  department_numbers: string[]
  learning_resource_types: string[]
  topics: string[][]
  primary_course_number: string
  extra_course_numbers?: string
  term: string
  year: string
  level: string[]
  image_src?: string
}

export interface OCWResource {
  title: string
  description?: string
  file?: string
  learning_resource_types?: string[]
  resource_type?: string
  file_type?: string
  content?: string
  // Video-specific fields
  youtube_key?: string
  archive_url?: string
  captions_file?: string
  transcript_file?: string
  thumbnail_file?: string
}

export interface OCWPage {
  title: string
  content?: string
}

export interface ParsedCourse {
  metadata: OCWCourseMetadata
  resources: Map<string, OCWResource>
  pages: Map<string, OCWPage>
  contentMap: Record<string, string>
  folderPath: string
}

export interface CourseStructure {
  id: string
  title: string
  description: string
  department: string
  courseNumber: string
  term: string
  year: string
  level: string
  instructors: string[]
  topics: string[]
  imageUrl: string | null
  sourceUrl: string
  modules: ModuleStructure[]
}

export interface ModuleStructure {
  title: string
  description: string | null
  orderIndex: number
  lessons: LessonStructure[]
}

export interface LessonStructure {
  title: string
  description: string | null
  orderIndex: number
  resources: ResourceStructure[]
}

export interface ResourceStructure {
  type: "VIDEO" | "PDF" | "READING" | "ASSIGNMENT" | "EXAM" | "TRANSCRIPT"
  title: string
  url: string
  content: string | null
  duration: number | null
  orderIndex: number
}

const COURSES_DIR = path.join(process.cwd(), "courses")

/**
 * Parse readings page to extract lesson-to-chapter/section mappings
 * Returns a map of lesson number -> array of chapter/section references
 *
 * The content format is like:
 * "0 Vectors Chapter 3 Week 1: Kinematics 1 1D Kinematics - ... Section 4.2 Section 4.3 2 1D Kinematics ..."
 */
function parseReadingsPage(pages: Map<string, OCWPage>): Map<number, string[]> {
  const lessonReadings = new Map<number, string[]>()
  const readingsPage = pages.get("readings")

  if (!readingsPage?.content) {
    return lessonReadings
  }

  const content = readingsPage.content

  // Find all lesson boundaries by looking for "number Title" patterns
  // A lesson starts with a number followed by uppercase letter (title start)
  // We need to find where each lesson's readings end (at the next lesson number)

  // First, find all positions of lesson numbers
  const lessonStarts: Array<{ lessonNum: number; index: number }> = []

  // Pattern: we need to find lesson numbers that aren't preceded by "Chapter" or "Section"
  // Look for patterns like " 1 1D" or " 15 Momentum" (number + space + Title starting with letter/number)
  // The trick is the lesson title often starts with "1D", "2D", or a capitalized word

  // Use a different approach: look for the table header structure
  // Format is: LESSON # LESSON TITLES READINGS followed by entries
  // Each entry is: number title readings

  // Split by common boundaries first
  const cleanContent = content
    .replace(/Week \d+:[^0-9]*/g, ' WEEK_MARKER ')  // Mark week boundaries
    .replace(/Deep Dive \d+[^0-9]*/g, ' ')  // Remove deep dives
    .replace(/No Reading/g, ' ')  // Remove "No Reading"

  // Look for lesson patterns: digit(s) at word boundary, not after "Chapter" or "Section"
  // Positive lookahead for lesson title (uppercase letter or digit followed by D for 1D, 2D)
  const lessonPattern = /(?<!Chapter\s)(?<!Section[s]?\s)(?<!Sections\s)(?<!\.)(?:^|[\s])(\d{1,2})\s+([12]D\s|[A-Z][a-z])/g

  let match
  while ((match = lessonPattern.exec(cleanContent)) !== null) {
    const lessonNum = parseInt(match[1])
    if (lessonNum <= 40) {
      lessonStarts.push({ lessonNum, index: match.index })
    }
  }

  // Sort by index to process in order
  lessonStarts.sort((a, b) => a.index - b.index)

  // Remove duplicates (keep first occurrence)
  const seenLessons = new Set<number>()
  const uniqueStarts = lessonStarts.filter(s => {
    if (seenLessons.has(s.lessonNum)) return false
    seenLessons.add(s.lessonNum)
    return true
  })

  // For each lesson, extract the text until the next lesson and find Section/Chapter references
  for (let i = 0; i < uniqueStarts.length; i++) {
    const start = uniqueStarts[i]
    const endIndex = i < uniqueStarts.length - 1
      ? uniqueStarts[i + 1].index
      : cleanContent.length

    const lessonText = cleanContent.slice(start.index, endIndex)

    // Extract Section and Chapter references from this lesson's text
    const readings: string[] = []

    // Find "Section X.Y" patterns
    const sectionMatches = lessonText.match(/Section[s]?\s+[\d.–-]+/gi)
    if (sectionMatches) {
      readings.push(...sectionMatches)
    }

    // Find "Chapter X" patterns (but only as readings, not lesson markers)
    const chapterMatches = lessonText.match(/Chapter\s+\d+/gi)
    if (chapterMatches) {
      readings.push(...chapterMatches)
    }

    if (readings.length > 0) {
      lessonReadings.set(start.lessonNum, readings)
    }
  }

  return lessonReadings
}

/**
 * Extract chapter numbers from reading references
 * e.g., "Section 4.2" -> 4, "Chapter 3" -> 3, "Sections 7.1–7.3" -> 7
 */
function extractChapterNumbers(readings: string[]): number[] {
  const chapters = new Set<number>()

  for (const reading of readings) {
    // Extract from "Section X.Y" - chapter is the integer part
    const sectionMatch = reading.match(/Section[s]?\s+(\d+)/i)
    if (sectionMatch) {
      chapters.add(parseInt(sectionMatch[1]))
    }

    // Extract from "Chapter X"
    const chapterMatch = reading.match(/Chapter\s+(\d+)/i)
    if (chapterMatch) {
      chapters.add(parseInt(chapterMatch[1]))
    }
  }

  return Array.from(chapters).sort((a, b) => a - b)
}

/**
 * Get all course folders in the courses directory
 */
export function getAvailableCourseFolders(): string[] {
  if (!fs.existsSync(COURSES_DIR)) {
    return []
  }

  const folders: string[] = []

  function scanDirectory(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true })

    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        const fullPath = path.join(dir, entry.name)
        // Check if this directory has a data.json (indicates it's a course root)
        const dataJsonPath = path.join(fullPath, "data.json")
        if (fs.existsSync(dataJsonPath)) {
          // Verify it's a course data.json (has course_title)
          try {
            const data = JSON.parse(fs.readFileSync(dataJsonPath, "utf-8"))
            if (data.course_title) {
              folders.push(fullPath)
            }
          } catch {
            // Not a valid course, continue scanning
            scanDirectory(fullPath)
          }
        } else {
          scanDirectory(fullPath)
        }
      }
    }
  }

  scanDirectory(COURSES_DIR)
  return folders
}

/**
 * Parse a single course folder
 */
export function parseCourseFolder(folderPath: string): ParsedCourse | null {
  const dataJsonPath = path.join(folderPath, "data.json")

  if (!fs.existsSync(dataJsonPath)) {
    return null
  }

  try {
    const metadata: OCWCourseMetadata = JSON.parse(
      fs.readFileSync(dataJsonPath, "utf-8")
    )

    // Parse content map
    const contentMapPath = path.join(folderPath, "content_map.json")
    let contentMap: Record<string, string> = {}
    if (fs.existsSync(contentMapPath)) {
      contentMap = JSON.parse(fs.readFileSync(contentMapPath, "utf-8"))
    }

    // Parse resources
    const resources = new Map<string, OCWResource>()
    const resourcesDir = path.join(folderPath, "resources")
    if (fs.existsSync(resourcesDir)) {
      const resourceFolders = fs.readdirSync(resourcesDir, {
        withFileTypes: true,
      })
      for (const folder of resourceFolders) {
        if (folder.isDirectory()) {
          const resourceDataPath = path.join(
            resourcesDir,
            folder.name,
            "data.json"
          )
          if (fs.existsSync(resourceDataPath)) {
            try {
              const resourceData: OCWResource = JSON.parse(
                fs.readFileSync(resourceDataPath, "utf-8")
              )
              resources.set(folder.name, resourceData)
            } catch {
              // Skip invalid resource
            }
          }
        }
      }
    }

    // Parse pages
    const pages = new Map<string, OCWPage>()
    const pagesDir = path.join(folderPath, "pages")
    if (fs.existsSync(pagesDir)) {
      const pageFolders = fs.readdirSync(pagesDir, { withFileTypes: true })
      for (const folder of pageFolders) {
        if (folder.isDirectory()) {
          const pageDataPath = path.join(pagesDir, folder.name, "data.json")
          if (fs.existsSync(pageDataPath)) {
            try {
              const pageData: OCWPage = JSON.parse(
                fs.readFileSync(pageDataPath, "utf-8")
              )
              pages.set(folder.name, pageData)
            } catch {
              // Skip invalid page
            }
          }
        }
      }
    }

    return {
      metadata,
      resources,
      pages,
      contentMap,
      folderPath,
    }
  } catch (error) {
    console.error(`Error parsing course folder ${folderPath}:`, error)
    return null
  }
}

/**
 * Convert parsed course to database-ready structure
 * Detects week-based structure and organizes accordingly
 */
export function buildCourseStructure(parsed: ParsedCourse): CourseStructure {
  const { metadata, resources, folderPath } = parsed
  const siteUid = metadata.site_uid

  // Check for week-based structure
  const pagesDir = path.join(folderPath, "pages")
  let weekFolders: string[] = []
  if (fs.existsSync(pagesDir)) {
    weekFolders = fs.readdirSync(pagesDir)
      .filter(name => name.startsWith("week-"))
      .sort((a, b) => {
        // Sort by week number
        const numA = parseInt(a.match(/week-(\d+)/)?.[1] || "0")
        const numB = parseInt(b.match(/week-(\d+)/)?.[1] || "0")
        return numA - numB
      })
  }

  let modules: ModuleStructure[]

  if (weekFolders.length > 0) {
    // Use week-based organization
    modules = buildWeekBasedModules(parsed, weekFolders)
  } else {
    // Check for unit-based structure (e.g., biochemistry/, genetics/, molecular-biology/)
    const unitFolders = detectUnitFolders(folderPath)
    if (unitFolders.length > 0) {
      // Use unit-based organization (courses like Fundamentals of Biology)
      modules = buildUnitBasedModules(parsed, unitFolders)
    } else {
      // Fall back to content-type organization
      modules = buildContentTypeModules(parsed)
    }
  }

  // Build instructors list
  const instructors = metadata.instructors?.map((i) => i.title) || []

  // Build topics list
  const topics = metadata.topics?.flat() || []

  // Determine image URL
  let imageUrl: string | null = null
  if (metadata.image_src) {
    imageUrl = `/api/courses/static/${encodeURIComponent(metadata.site_uid)}/${metadata.image_src.replace("./", "")}`
  }

  return {
    id: metadata.site_uid,
    title: metadata.course_title,
    description: metadata.course_description,
    department: `MIT ${metadata.department_numbers.join(", ")}`,
    courseNumber: metadata.primary_course_number,
    term: metadata.term,
    year: metadata.year,
    level: metadata.level.join(", "),
    instructors,
    topics: [...new Set(topics)],
    imageUrl,
    sourceUrl: `https://ocw.mit.edu/courses/${metadata.primary_course_number.replace(".", "-").toLowerCase()}-${metadata.course_title.toLowerCase().replace(/\s+/g, "-")}-${metadata.term.toLowerCase()}-${metadata.year}/`,
    modules,
  }
}

/**
 * Detect unit-based folder structure (e.g., biochemistry, genetics, molecular-biology)
 * Returns array of unit folder names with their topic subfolders
 */
function detectUnitFolders(folderPath: string): Array<{ name: string; topics: string[] }> {
  const pagesDir = path.join(folderPath, "pages")
  if (!fs.existsSync(pagesDir)) return []

  const units: Array<{ name: string; topics: string[] }> = []

  // Known unit patterns to look for
  const unitPatterns = [
    /^(biochemistry|genetics|molecular-biology|recombinant-dna)$/i,
    /^unit-\d+$/i,
    /^module-\d+$/i,
  ]

  // Folders to skip (not units)
  const skipFolders = new Set([
    "syllabus", "index", "calendar", "resource-index", "study-materials",
    "assignments", "exams", "readings", "lecture-notes", "download"
  ])

  const entries = fs.readdirSync(pagesDir, { withFileTypes: true })

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (skipFolders.has(entry.name)) continue
    if (entry.name.startsWith("week-")) continue  // Week-based, not unit-based

    const unitPath = path.join(pagesDir, entry.name)

    // Check if this folder has topic subfolders (sessions within a unit)
    const subfolders = fs.readdirSync(unitPath, { withFileTypes: true })
      .filter(e => e.isDirectory())
      .map(e => e.name)
      .filter(name => !name.startsWith(".") && name !== "index")

    // A unit should have at least 2 topic subfolders
    if (subfolders.length >= 2) {
      units.push({ name: entry.name, topics: subfolders })
    }
  }

  // Sort units by a sensible order (if they match known patterns)
  const unitOrder = ["biochemistry", "molecular-biology", "genetics", "recombinant-dna"]
  units.sort((a, b) => {
    const aIdx = unitOrder.indexOf(a.name.toLowerCase())
    const bIdx = unitOrder.indexOf(b.name.toLowerCase())
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx
    if (aIdx !== -1) return -1
    if (bIdx !== -1) return 1
    return a.name.localeCompare(b.name)
  })

  return units
}

/**
 * Build modules organized by units (for courses like Fundamentals of Biology)
 */
function buildUnitBasedModules(
  parsed: ParsedCourse,
  unitFolders: Array<{ name: string; topics: string[] }>
): ModuleStructure[] {
  const { metadata, resources, folderPath, pages } = parsed
  const siteUid = metadata.site_uid
  const pagesDir = path.join(folderPath, "pages")
  const modules: ModuleStructure[] = []

  // Build a map of resource titles to resources for matching
  const videosByTitle = new Map<string, OCWResource>()
  const pdfsByTitle = new Map<string, OCWResource>()
  const problemsBySession = new Map<string, Array<{ key: string; resource: OCWResource }>>()

  resources.forEach((resource, key) => {
    if (resource.youtube_key || resource.archive_url) {
      // Video resource - index by cleaned title
      if (resource.title) {
        const cleanTitle = resource.title.toLowerCase().replace(/,?\s*excerpt\s*\d*/i, "").trim()
        if (!videosByTitle.has(cleanTitle)) {
          videosByTitle.set(cleanTitle, resource)
        }
        // Also store with full title for exact matches
        videosByTitle.set(resource.title.toLowerCase(), resource)
      }
    } else if (resource.file_type?.includes("pdf")) {
      // PDF resource
      if (resource.title) {
        pdfsByTitle.set(resource.title.toLowerCase(), resource)
      }

      // Check if it's a problem set for a session
      if (key.match(/prob|sol/i) && resource.title) {
        // Try to match to a session
        const titleLower = resource.title.toLowerCase()
        // Problems/Solutions pattern - group by topic
        videosByTitle.forEach((_, topicTitle) => {
          if (titleLower.includes(topicTitle.split(",")[0]?.trim() || "___")) {
            if (!problemsBySession.has(topicTitle)) {
              problemsBySession.set(topicTitle, [])
            }
            problemsBySession.get(topicTitle)!.push({ key, resource })
          }
        })
      }
    }
  })

  // Process each unit
  unitFolders.forEach((unit, unitIndex) => {
    const unitPath = path.join(pagesDir, unit.name)
    const unitDataPath = path.join(unitPath, "data.json")

    // Get unit title
    let unitTitle = unit.name
      .split("-")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")

    if (fs.existsSync(unitDataPath)) {
      try {
        const unitData = JSON.parse(fs.readFileSync(unitDataPath, "utf-8"))
        unitTitle = unitData.title || unitTitle
      } catch {}
    }

    const lessons: LessonStructure[] = []

    // Sort topics - try to extract session numbers or use alphabetical order
    const sortedTopics = [...unit.topics].sort((a, b) => {
      // Try to find an order from the topic page content or title
      return a.localeCompare(b)
    })

    // Process each topic in the unit
    sortedTopics.forEach((topic, topicIndex) => {
      const topicPath = path.join(unitPath, topic)
      const topicDataPath = path.join(topicPath, "data.json")

      if (!fs.existsSync(topicDataPath)) return

      try {
        const topicData = JSON.parse(fs.readFileSync(topicDataPath, "utf-8"))
        const topicTitle = topicData.title || topic.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
        const topicContent = topicData.content || ""

        const lessonResources: ResourceStructure[] = []
        let resourceIndex = 0

        // Find videos that match this topic title
        const topicTitleLower = topicTitle.toLowerCase()
        const topicTitleClean = topicTitleLower.replace(/,?\s*excerpt\s*\d*/i, "").trim()

        // Collect all matching videos
        const matchingVideos: Array<{ title: string; resource: OCWResource; excerptNum: number }> = []

        resources.forEach((resource, key) => {
          if (resource.youtube_key || resource.archive_url) {
            if (resource.title) {
              const videoTitleLower = resource.title.toLowerCase()
              const videoTitleClean = videoTitleLower.replace(/,?\s*excerpt\s*\d*/i, "").trim()

              // Match if the video title starts with or contains the topic title
              if (videoTitleClean === topicTitleClean ||
                  videoTitleLower.startsWith(topicTitleClean) ||
                  topicTitleClean.includes(videoTitleClean)) {
                // Extract excerpt number for ordering
                const excerptMatch = resource.title.match(/excerpt\s*(\d+)/i)
                const excerptNum = excerptMatch ? parseInt(excerptMatch[1]) : 0

                matchingVideos.push({
                  title: resource.title,
                  resource,
                  excerptNum
                })
              }
            }
          }
        })

        // Sort videos by excerpt number
        matchingVideos.sort((a, b) => a.excerptNum - b.excerptNum)

        // Add videos to lesson resources
        for (const video of matchingVideos) {
          lessonResources.push({
            type: "VIDEO" as const,
            title: video.title,
            url: getResourceUrl(video.resource, siteUid),
            content: null,
            duration: null,
            orderIndex: resourceIndex++,
          })
        }

        // Find matching problem sets and solutions
        const topicWords = topicTitleClean.split(/[\s,]+/).filter((w: string) => w.length > 3)
        resources.forEach((resource, key) => {
          if (!resource.file_type?.includes("pdf")) return
          if (!resource.title) return

          const resourceTitleLower = resource.title.toLowerCase()

          // Check if this is a problems or solutions PDF for this topic
          if ((key.includes("prob") || key.includes("sol") ||
               resourceTitleLower.includes("problem") || resourceTitleLower.includes("solution")) &&
              topicWords.some((w: string) => resourceTitleLower.includes(w))) {
            // Determine type based on content
            const isProblem = resourceTitleLower.includes("problem") && !resourceTitleLower.includes("solution")
            const isSolution = resourceTitleLower.includes("solution")

            lessonResources.push({
              type: "ASSIGNMENT" as const,
              title: isSolution ? "📝 Solutions" : isProblem ? "📋 Problems" : resource.title,
              url: getResourceUrl(resource, siteUid),
              content: null,
              duration: null,
              orderIndex: resourceIndex++,
            })
          }
        })

        // If we found resources or there's substantial content, create the lesson
        if (lessonResources.length > 0 || topicContent.length > 100) {
          lessons.push({
            title: topicTitle,
            description: topicContent.length > 100 ? topicContent : null,
            orderIndex: topicIndex,
            resources: lessonResources,
          })
        }
      } catch (error) {
        console.error(`Error parsing topic ${topic}:`, error)
      }
    })

    // Check for exam in this unit
    const examTopic = unit.topics.find(t => t.includes("exam"))
    if (examTopic) {
      const examPath = path.join(unitPath, examTopic, "data.json")
      if (fs.existsSync(examPath)) {
        try {
          const examData = JSON.parse(fs.readFileSync(examPath, "utf-8"))
          const examResources: ResourceStructure[] = []

          // Find matching exam PDFs
          resources.forEach((resource, key) => {
            if (resource.file_type?.includes("pdf") &&
                (key.includes("exam") || resource.title?.toLowerCase().includes("exam"))) {
              // Check if it's for this unit
              const unitNum = unitIndex + 1
              if (key.includes(`exam${unitNum}`) ||
                  resource.title?.toLowerCase().includes(`exam ${unitNum}`)) {
                examResources.push({
                  type: "EXAM" as const,
                  title: resource.title || `Exam ${unitNum}`,
                  url: getResourceUrl(resource, siteUid),
                  content: null,
                  duration: null,
                  orderIndex: examResources.length,
                })
              }
            }
          })

          if (examResources.length > 0) {
            lessons.push({
              title: examData.title || `Unit ${unitIndex + 1} Exam`,
              description: examData.content || null,
              orderIndex: lessons.length,
              resources: examResources,
            })
          }
        } catch {}
      }
    }

    if (lessons.length > 0) {
      modules.push({
        title: unitTitle,
        description: null,
        orderIndex: unitIndex,
        lessons,
      })
    }
  })

  return modules
}

/**
 * Build modules organized by weeks (for courses like Classical Mechanics)
 */
function buildWeekBasedModules(parsed: ParsedCourse, weekFolders: string[]): ModuleStructure[] {
  const { metadata, resources, folderPath, pages } = parsed
  const siteUid = metadata.site_uid
  const pagesDir = path.join(folderPath, "pages")
  const modules: ModuleStructure[] = []

  // Parse readings page to get lesson-to-chapter mappings
  const lessonReadings = parseReadingsPage(pages)

  // Build a lookup map for video resources by their key patterns
  const videoResources = new Map<string, OCWResource>()
  const psetPdfResources = new Map<number, OCWResource>()
  const workedExampleVideos = new Map<string, OCWResource>()
  const textbookChapters = new Map<number, OCWResource>()
  const usedChapters = new Set<number>()

  resources.forEach((resource, key) => {
    // Video lectures: keys like "1-1", "2-3", "10-2"
    const videoMatch = key.match(/^(\d+)-(\d+)$/)
    if (videoMatch && (resource.youtube_key || resource.archive_url)) {
      videoResources.set(key, resource)
      return
    }

    // Worked example videos: keys like "ps-1-1", "ps-2-3"
    const psVideoMatch = key.match(/^ps-(\d+)-(\d+)$/)
    if (psVideoMatch && (resource.youtube_key || resource.archive_url)) {
      workedExampleVideos.set(key, resource)
      return
    }

    // Problem set PDFs: keys like "mit8_01f16_pset1_new", "mit8_01f16_pset2"
    const psetMatch = key.match(/pset(\d+)/)
    if (psetMatch && resource.file_type?.includes("pdf")) {
      psetPdfResources.set(parseInt(psetMatch[1]), resource)
      return
    }

    // Textbook chapters: keys like "mit8_01scs22_chapter1", "mit8_01scs22_chapter10"
    const chapterMatch = key.match(/chapter(\d+)/)
    if (chapterMatch && (resource.learning_resource_types?.includes("Open Textbooks") || key.includes("chapter"))) {
      textbookChapters.set(parseInt(chapterMatch[1]), resource)
      return
    }
  })

  // Process each week
  weekFolders.forEach((weekFolder, weekIndex) => {
    const weekPath = path.join(pagesDir, weekFolder)
    const weekDataPath = path.join(weekPath, "data.json")

    if (!fs.existsSync(weekDataPath)) return

    try {
      const weekData = JSON.parse(fs.readFileSync(weekDataPath, "utf-8"))
      const weekTitle = weekData.title || `Week ${weekIndex + 1}`
      const weekNumber = parseInt(weekFolder.match(/week-(\d+)/)?.[1] || String(weekIndex + 1))

      // Get subfolders in this week (lessons, worked examples, problem set)
      const weekContents = fs.readdirSync(weekPath, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .sort()

      const lessons: LessonStructure[] = []
      let lessonIndex = 0

      // Group lesson videos by their first number (e.g., all 1.x together, all 2.x together)
      const lessonGroups = new Map<number, Array<{ subfolder: string; videoKey: string }>>()
      const workedExamples: Array<{ subfolder: string; videoKey: string }> = []
      let problemSetFolder: string | null = null
      let weekIntroFolder: string | null = null

      for (const subfolder of weekContents) {
        // Week introduction
        if (subfolder.includes("introduction") || subfolder === `week-${weekNumber}-introduction`) {
          weekIntroFolder = subfolder
          continue
        }

        // Problem set folder
        if (subfolder.startsWith("problem-set-")) {
          problemSetFolder = subfolder
          continue
        }

        // Worked examples (ps.x.x or ps-x-x patterns)
        if (subfolder.startsWith("ps.") || subfolder.startsWith("ps-")) {
          const psMatch = subfolder.match(/ps[.-](\d+)[.-](\d+)/)
          if (psMatch) {
            const psKey = `ps-${psMatch[1]}-${psMatch[2]}`
            workedExamples.push({ subfolder, videoKey: psKey })
          }
          continue
        }

        // Lesson videos (e.g., "1-1-coordinate-systems...")
        const lessonMatch = subfolder.match(/^(\d+)-(\d+)-/)
        if (lessonMatch) {
          const lessonNum = parseInt(lessonMatch[1])
          const videoNum = parseInt(lessonMatch[2])
          const videoKey = `${lessonNum}-${videoNum}`

          if (!lessonGroups.has(lessonNum)) {
            lessonGroups.set(lessonNum, [])
          }
          lessonGroups.get(lessonNum)!.push({ subfolder, videoKey })
        }
      }

      // Add week introduction if present
      if (weekIntroFolder) {
        const introDataPath = path.join(weekPath, weekIntroFolder, "data.json")
        let introTitle = `Week ${weekNumber} Introduction`
        if (fs.existsSync(introDataPath)) {
          try {
            const introData = JSON.parse(fs.readFileSync(introDataPath, "utf-8"))
            introTitle = introData.title || introTitle
          } catch {}
        }

        // Check if there's an intro video resource
        const introVideoKey = `${weekNumber}-0`
        const introResource = videoResources.get(introVideoKey)

        lessons.push({
          title: introTitle,
          description: null,
          orderIndex: lessonIndex++,
          resources: introResource ? [{
            type: "VIDEO" as const,
            title: introTitle,
            url: getResourceUrl(introResource, siteUid),
            content: null,
            duration: null,
            orderIndex: 0,
          }] : [],
        })
      }

      // Build lessons from grouped videos
      const sortedLessonNums = Array.from(lessonGroups.keys()).sort((a, b) => a - b)

      for (const lessonNum of sortedLessonNums) {
        const videos = lessonGroups.get(lessonNum)!
        videos.sort((a, b) => {
          const numA = parseInt(a.videoKey.split("-")[1])
          const numB = parseInt(b.videoKey.split("-")[1])
          return numA - numB
        })

        // Get lesson title from first video's page data or resource title
        let lessonTitle = `Lesson ${lessonNum}`
        const firstVideoResource = videoResources.get(videos[0].videoKey)
        if (firstVideoResource?.title) {
          // Extract lesson name from video title (e.g., "1.1 Position Vector" -> use resource title to infer)
          // Try to find a common topic from the first video
          const titleParts = firstVideoResource.title.match(/^\d+\.\d+\s+(.+)$/)
          if (titleParts) {
            lessonTitle = `Lesson ${lessonNum}: ${titleParts[1].split(' ').slice(0, 4).join(' ')}`
          }
        }

        // Try reading the first subfolder's data.json for better title
        const firstSubfolderDataPath = path.join(weekPath, videos[0].subfolder, "data.json")
        if (fs.existsSync(firstSubfolderDataPath)) {
          try {
            const subfolderData = JSON.parse(fs.readFileSync(firstSubfolderDataPath, "utf-8"))
            if (subfolderData.title) {
              // Use first part of title before any specific detail
              const match = subfolderData.title.match(/^\d+\.\d+\s+(.+)$/)
              if (match) {
                lessonTitle = `Lesson ${lessonNum}: ${match[1]}`
              }
            }
          } catch {}
        }

        // Build resources for this lesson - readings first, then videos
        const lessonResources: ResourceStructure[] = []
        let orderIndex = 0

        // Add textbook readings first (read before watching)
        const readings = lessonReadings.get(lessonNum)
        if (readings) {
          const chapterNums = extractChapterNumbers(readings)

          for (const chapterNum of chapterNums) {
            const chapterResource = textbookChapters.get(chapterNum)
            if (chapterResource) {
              usedChapters.add(chapterNum)
              const chapterTitle = `Chapter ${chapterNum}`

              lessonResources.push({
                type: "READING" as const,
                title: `📖 ${chapterTitle}`,
                url: getResourceUrl(chapterResource, siteUid),
                content: null,
                duration: null,
                orderIndex: orderIndex++,
              })
            }
          }
        }

        // Then add videos
        for (const v of videos) {
          const resource = videoResources.get(v.videoKey)
          if (resource) {
            lessonResources.push({
              type: "VIDEO" as const,
              title: resource.title || `Video ${lessonNum}.${orderIndex + 1}`,
              url: getResourceUrl(resource, siteUid),
              content: null,
              duration: null,
              orderIndex: orderIndex++,
            })
          }
        }

        if (lessonResources.length > 0) {
          lessons.push({
            title: lessonTitle,
            description: null,
            orderIndex: lessonIndex++,
            resources: lessonResources,
          })
        }
      }

      // Add worked examples lesson
      if (workedExamples.length > 0) {
        workedExamples.sort((a, b) => {
          const [, numA1, numA2] = a.videoKey.match(/ps-(\d+)-(\d+)/) || [, "0", "0"]
          const [, numB1, numB2] = b.videoKey.match(/ps-(\d+)-(\d+)/) || [, "0", "0"]
          return parseInt(numA1) * 100 + parseInt(numA2) - (parseInt(numB1) * 100 + parseInt(numB2))
        })

        const workedExampleResources: ResourceStructure[] = workedExamples.map((we, idx) => {
          const resource = workedExampleVideos.get(we.videoKey)
          return {
            type: "VIDEO" as const,
            title: resource?.title || `Worked Example ${idx + 1}`,
            url: resource ? getResourceUrl(resource, siteUid) : "",
            content: null,
            duration: null,
            orderIndex: idx,
          }
        }).filter(r => r.url !== "")

        if (workedExampleResources.length > 0) {
          lessons.push({
            title: `Week ${weekNumber} Worked Examples`,
            description: "Guided problem solving examples",
            orderIndex: lessonIndex++,
            resources: workedExampleResources,
          })
        }
      }

      // Add problem set lesson
      const psetResource = psetPdfResources.get(weekNumber)
      if (psetResource || problemSetFolder) {
        const psetResources: ResourceStructure[] = []

        if (psetResource) {
          psetResources.push({
            type: "ASSIGNMENT" as const,
            title: psetResource.title || `Problem Set ${weekNumber}`,
            url: getResourceUrl(psetResource, siteUid),
            content: null,
            duration: null,
            orderIndex: 0,
          })
        }

        lessons.push({
          title: `Problem Set ${weekNumber}`,
          description: "Weekly problem set",
          orderIndex: lessonIndex++,
          resources: psetResources,
        })
      }

      if (lessons.length > 0) {
        modules.push({
          title: weekTitle,
          description: null,
          orderIndex: weekIndex,
          lessons,
        })
      }
    } catch (error) {
      console.error(`Error parsing week ${weekFolder}:`, error)
    }
  })

  // Add supplementary modules (textbook chapters not linked to lessons, review materials, etc.)
  const supplementaryModules = buildSupplementaryModules(parsed, usedChapters)
  modules.push(...supplementaryModules)

  return modules
}

/**
 * Build supplementary modules (textbook, review materials, etc.)
 * @param usedChapters - Set of chapter numbers already linked to lessons (to exclude from supplementary)
 */
function buildSupplementaryModules(parsed: ParsedCourse, usedChapters: Set<number> = new Set()): ModuleStructure[] {
  const { metadata, resources, folderPath, pages } = parsed
  const siteUid = metadata.site_uid
  const modules: ModuleStructure[] = []
  let moduleIndex = 100 // Start after week modules

  // Collect textbook chapters that weren't linked to lessons
  const textbookChapters: Array<{ key: string; resource: OCWResource; order: number }> = []

  resources.forEach((resource, key) => {
    const isTextbook = resource.learning_resource_types?.includes("Open Textbooks") ||
      key.includes("chapter")

    if (isTextbook) {
      const chapterMatch = key.match(/chapter(\d+)/)
      const order = chapterMatch ? parseInt(chapterMatch[1]) : 0
      // Only include chapters not already linked to lessons
      if (!usedChapters.has(order)) {
        textbookChapters.push({ key, resource, order })
      }
    }
  })

  if (textbookChapters.length > 0) {
    textbookChapters.sort((a, b) => a.order - b.order)

    modules.push({
      title: "Supplementary Readings",
      description: "Additional textbook chapters and reference materials",
      orderIndex: moduleIndex++,
      lessons: textbookChapters.map((item, index) => {
        // Format as "Chapter X" regardless of original title
        const title = `Chapter ${item.order}`
        return {
          title,
          description: item.resource.description || null,
          orderIndex: index,
          resources: [{
            type: "PDF" as const,
            title,
            url: getResourceUrl(item.resource, siteUid),
            content: null,
            duration: null,
            orderIndex: 0,
          }],
        }
      }),
    })
  }

  // Check for review/vectors module
  const pagesDir = path.join(folderPath, "pages")
  if (fs.existsSync(path.join(pagesDir, "review-vectors"))) {
    const reviewVideos: ResourceStructure[] = []

    resources.forEach((resource, key) => {
      // Review videos: keys like "0-1", "0-2" etc.
      const reviewMatch = key.match(/^0-(\d+)$/)
      if (reviewMatch && (resource.youtube_key || resource.archive_url)) {
        reviewVideos.push({
          type: "VIDEO" as const,
          title: resource.title || `Review Video ${reviewMatch[1]}`,
          url: getResourceUrl(resource, siteUid),
          content: null,
          duration: null,
          orderIndex: parseInt(reviewMatch[1]),
        })
      }
    })

    if (reviewVideos.length > 0) {
      reviewVideos.sort((a, b) => a.orderIndex - b.orderIndex)
      modules.unshift({ // Add at beginning
        title: "Review: Vectors",
        description: "Prerequisite review of vector mathematics",
        orderIndex: -1,
        lessons: [{
          title: "Vector Review Videos",
          description: null,
          orderIndex: 0,
          resources: reviewVideos,
        }],
      })
    }
  }

  return modules
}

/**
 * Build modules organized by content type (fallback for non-week-based courses)
 */
function buildContentTypeModules(parsed: ParsedCourse): ModuleStructure[] {
  const { metadata, resources, pages } = parsed
  const siteUid = metadata.site_uid

  // Group resources by type
  const videoLectures: Array<{ key: string; resource: OCWResource; order: number }> = []
  const lectureNotes: Array<{ key: string; resource: OCWResource; order: number }> = [] // PDFs with session numbers
  const lectures: Array<{ key: string; resource: OCWResource; order: number }> = [] // Other lecture materials
  const textbookChapters: Array<{ key: string; resource: OCWResource; order: number }> = []
  const readings: Array<{ key: string; resource: OCWResource; order: number }> = []
  const assignments: Array<{ key: string; resource: OCWResource; order: number }> = []
  const cases: Array<{ key: string; resource: OCWResource; order: number }> = []
  const problemSets: Array<{ key: string; resource: OCWResource; order: number }> = []
  const exams: Array<{ key: string; resource: OCWResource; order: number }> = []
  const templates: Array<{ key: string; resource: OCWResource; order: number }> = [] // XLS, templates, etc.

  resources.forEach((resource, key) => {
    const chapterMatch = key.match(/chapter(\d+)/)
    const psetMatch = key.match(/pset(\d+)/)
    // Only use key-based ordering for specific patterns like "1-2" at the start (lesson numbers)
    // Avoid matching arbitrary trailing numbers on video keys
    const lessonKeyMatch = key.match(/^(\d+)-(\d+)/)

    let order = 0

    // Check if this is a video - prioritize title-based ordering for videos
    const isVideo = !!(resource.youtube_key || resource.archive_url)

    // For videos, try title-based extraction FIRST (more reliable than key patterns)
    if (isVideo && resource.title) {
      // Try "Session X, Part Y" pattern (e.g., "Session 3, Part 1: Financing...")
      const sessionMatch = resource.title.match(/Session\s+(\d+),?\s*Part\s+(\d+)/i)
      if (sessionMatch) {
        order = parseInt(sessionMatch[1]) * 100 + parseInt(sessionMatch[2])
      } else {
        // Try "Lecture X" or "Lecture X:" pattern
        const lectureMatch = resource.title.match(/Lecture\s+(\d+)/i)
        if (lectureMatch) {
          order = parseInt(lectureMatch[1])
        } else {
          // Try "X.Y" pattern at start of title (e.g., "1.2 Position Vector")
          const numMatch = resource.title.match(/^(\d+)\.(\d+)/)
          if (numMatch) {
            order = parseInt(numMatch[1]) * 100 + parseInt(numMatch[2])
          } else {
            // Try just a number at the start
            const startNumMatch = resource.title.match(/^(\d+)/)
            if (startNumMatch) {
              order = parseInt(startNumMatch[1])
            }
          }
        }
      }
    }

    // For non-videos, or if title extraction didn't work, use key-based ordering
    if (order === 0) {
      if (chapterMatch) {
        order = parseInt(chapterMatch[1])
      } else if (psetMatch) {
        order = parseInt(psetMatch[1])
      } else if (lessonKeyMatch) {
        // Only use "X-Y" pattern at start of key (e.g., "1-2" for lesson 1.2)
        order = parseInt(lessonKeyMatch[1]) * 100 + parseInt(lessonKeyMatch[2])
      }
    }

    // Fallback: try title-based extraction for non-videos if order is still 0
    if (order === 0 && resource.title && !isVideo) {
      const sessionMatch = resource.title.match(/Session\s+(\d+),?\s*Part\s+(\d+)/i)
      if (sessionMatch) {
        order = parseInt(sessionMatch[1]) * 100 + parseInt(sessionMatch[2])
      } else {
        const lectureMatch = resource.title.match(/Lecture\s+(\d+)/i)
        if (lectureMatch) {
          order = parseInt(lectureMatch[1])
        } else {
          const numMatch = resource.title.match(/^(\d+)\.(\d+)/)
          if (numMatch) {
            order = parseInt(numMatch[1]) * 100 + parseInt(numMatch[2])
          } else {
            const startNumMatch = resource.title.match(/^(\d+)/)
            if (startNumMatch) {
              order = parseInt(startNumMatch[1])
            }
          }
        }
      }
    }

    const isVideoLecture = (resource.youtube_key || resource.archive_url) &&
      (resource.learning_resource_types?.includes("Lecture Videos") ||
       resource.resource_type?.toLowerCase() === "video")

    const isTextbook = resource.learning_resource_types?.includes("Open Textbooks") ||
      key.includes("chapter")

    const isProblemSet = key.includes("pset")

    const isExam = resource.learning_resource_types?.includes("Exams") ||
      key.includes("exam") || key.includes("midterm") || key.includes("final")

    // Check for lecture notes PDFs (have session numbers in title like "Lecture 1.1" or "Lecture 2.1")
    const isLectureNotes = resource.learning_resource_types?.includes("Lecture Notes") &&
      resource.file_type?.includes("pdf") &&
      resource.title?.match(/Lecture\s+(\d+)\.(\d+)/i)

    // Check for templates (XLS files or files with "template" in key/title)
    const isTemplate = resource.file_type?.includes("excel") ||
      resource.file_type?.includes("spreadsheet") ||
      key.toLowerCase().includes("template") ||
      resource.title?.toLowerCase().includes("template")

    if (isVideoLecture) {
      videoLectures.push({ key, resource, order })
    } else if (isLectureNotes) {
      // Extract order from "Lecture X.Y" format
      const lectureMatch = resource.title?.match(/Lecture\s+(\d+)\.(\d+)/i)
      if (lectureMatch) {
        const noteOrder = parseInt(lectureMatch[1]) * 100 + parseInt(lectureMatch[2])
        lectureNotes.push({ key, resource, order: noteOrder })
      } else {
        lectureNotes.push({ key, resource, order })
      }
    } else if (isTemplate) {
      templates.push({ key, resource, order })
    } else if (isTextbook) {
      textbookChapters.push({ key, resource, order })
    } else if (key.includes("lec")) {
      lectures.push({ key, resource, order })
    } else if (key.includes("case")) {
      cases.push({ key, resource, order })
    } else if (isProblemSet) {
      problemSets.push({ key, resource, order })
    } else if (isExam) {
      exams.push({ key, resource, order })
    } else if (
      resource.learning_resource_types?.includes("Assignments") ||
      key.includes("assignment")
    ) {
      assignments.push({ key, resource, order })
    } else if (
      resource.learning_resource_types?.includes("Readings") ||
      key.includes("reading")
    ) {
      readings.push({ key, resource, order })
    }
  })

  // Deduplicate by title (some courses have multiple resource keys for the same video)
  const deduplicateByTitle = <T extends { resource: OCWResource }>(items: T[]): T[] => {
    const seen = new Set<string>()
    return items.filter(item => {
      const title = item.resource.title || ''
      if (seen.has(title)) return false
      seen.add(title)
      return true
    })
  }

  // Sort by order and deduplicate
  videoLectures.sort((a, b) => a.order - b.order)
  const uniqueVideoLectures = deduplicateByTitle(videoLectures)
  lectureNotes.sort((a, b) => a.order - b.order)
  const uniqueLectureNotes = deduplicateByTitle(lectureNotes)
  lectures.sort((a, b) => a.order - b.order)
  textbookChapters.sort((a, b) => a.order - b.order)
  cases.sort((a, b) => a.order - b.order)
  readings.sort((a, b) => a.order - b.order)
  assignments.sort((a, b) => a.order - b.order)
  problemSets.sort((a, b) => a.order - b.order)
  exams.sort((a, b) => a.order - b.order)
  templates.sort((a, b) => a.order - b.order)

  // Create a map of lecture notes by order for matching to videos
  const lectureNotesMap = new Map<number, typeof uniqueLectureNotes[0]>()
  for (const note of uniqueLectureNotes) {
    lectureNotesMap.set(note.order, note)
  }

  // Build modules
  const modules: ModuleStructure[] = []
  let moduleIndex = 0

  if (uniqueVideoLectures.length > 0) {
    modules.push({
      title: "Video Lectures",
      description: "Course video lectures",
      orderIndex: moduleIndex++,
      lessons: uniqueVideoLectures.map((item, index) => {
        // Build resources array - video first, then matching lecture notes
        const lessonResources: ResourceStructure[] = [{
          type: "VIDEO" as const,
          title: item.resource.title || `Video ${index + 1}`,
          url: getResourceUrl(item.resource, siteUid),
          content: null,
          duration: null,
          orderIndex: 0,
        }]

        // Check for matching lecture notes by order (e.g., order 101 = Session 1 Part 1)
        const matchingNote = lectureNotesMap.get(item.order)
        if (matchingNote) {
          // Clean up the title - remove course suffix
          let noteTitle = matchingNote.resource.title || "Lecture Slides"
          noteTitle = noteTitle.replace(/\s*-\s*15\.S21.*$/i, "").trim()
          noteTitle = noteTitle.replace(/^Lecture\s+\d+\.\d+\s*/i, "").trim() || "Lecture Slides"

          lessonResources.push({
            type: "PDF" as const,
            title: `📄 ${noteTitle}`,
            url: getResourceUrl(matchingNote.resource, siteUid),
            content: null,
            duration: null,
            orderIndex: 1,
          })
        }

        return {
          title: item.resource.title || `Video ${index + 1}`,
          description: item.resource.description || null,
          orderIndex: index,
          resources: lessonResources,
        }
      }),
    })
  }

  if (lectures.length > 0) {
    modules.push({
      title: "Lecture Notes",
      description: "Course lecture materials and presentations",
      orderIndex: moduleIndex++,
      lessons: lectures.map((item, index) => ({
        title: item.resource.title || `Lecture ${item.order}`,
        description: item.resource.description || null,
        orderIndex: index,
        resources: [{
          type: getResourceType(item.resource),
          title: item.resource.title || `Lecture ${item.order}`,
          url: getResourceUrl(item.resource, siteUid),
          content: null,
          duration: null,
          orderIndex: 0,
        }],
      })),
    })
  }

  if (textbookChapters.length > 0) {
    modules.push({
      title: "Online Textbook",
      description: "Course textbook chapters",
      orderIndex: moduleIndex++,
      lessons: textbookChapters.map((item, index) => {
        let title = item.resource.title || `Chapter ${item.order}`
        title = title.replace(/\.pdf$/i, "").replace(/^MIT8_01.*?_/i, "Chapter ")
        return {
          title,
          description: item.resource.description || null,
          orderIndex: index,
          resources: [{
            type: "PDF" as const,
            title,
            url: getResourceUrl(item.resource, siteUid),
            content: null,
            duration: null,
            orderIndex: 0,
          }],
        }
      }),
    })
  }

  if (cases.length > 0) {
    modules.push({
      title: "Case Studies",
      description: "Business case study materials",
      orderIndex: moduleIndex++,
      lessons: cases.map((item, index) => ({
        title: item.resource.title || `Case Study ${item.order}`,
        description: item.resource.description || null,
        orderIndex: index,
        resources: [{
          type: getResourceType(item.resource),
          title: item.resource.title || `Case Study ${item.order}`,
          url: getResourceUrl(item.resource, siteUid),
          content: null,
          duration: null,
          orderIndex: 0,
        }],
      })),
    })
  }

  if (readings.length > 0 || pages.has("readings")) {
    const readingsPage = pages.get("readings")
    modules.push({
      title: "Readings",
      description: readingsPage?.content?.slice(0, 200) || "Course reading materials",
      orderIndex: moduleIndex++,
      lessons: readings.length > 0
        ? readings.map((item, index) => ({
            title: item.resource.title || `Reading ${item.order}`,
            description: item.resource.description || null,
            orderIndex: index,
            resources: [{
              type: getResourceType(item.resource),
              title: item.resource.title || `Reading ${item.order}`,
              url: getResourceUrl(item.resource, siteUid),
              content: null,
              duration: null,
              orderIndex: 0,
            }],
          }))
        : [{
            title: "Course Readings",
            description: readingsPage?.content || null,
            orderIndex: 0,
            resources: [],
          }],
    })
  }

  if (problemSets.length > 0) {
    modules.push({
      title: "Problem Sets",
      description: "Course problem sets and exercises",
      orderIndex: moduleIndex++,
      lessons: problemSets.map((item, index) => ({
        title: item.resource.title || `Problem Set ${index + 1}`,
        description: item.resource.description || null,
        orderIndex: index,
        resources: [{
          type: "ASSIGNMENT" as const,
          title: item.resource.title || `Problem Set ${index + 1}`,
          url: getResourceUrl(item.resource, siteUid),
          content: null,
          duration: null,
          orderIndex: 0,
        }],
      })),
    })
  }

  if (assignments.length > 0 || pages.has("assignments")) {
    const assignmentsPage = pages.get("assignments")
    modules.push({
      title: "Assignments",
      description: "Course assignments and projects",
      orderIndex: moduleIndex++,
      lessons: assignments.length > 0
        ? assignments.map((item, index) => ({
            title: item.resource.title || `Assignment ${item.order}`,
            description: item.resource.description || null,
            orderIndex: index,
            resources: [{
              type: "ASSIGNMENT" as const,
              title: item.resource.title || `Assignment ${item.order}`,
              url: getResourceUrl(item.resource, siteUid),
              content: null,
              duration: null,
              orderIndex: 0,
            }],
          }))
        : [{
            title: "Course Assignments",
            description: assignmentsPage?.content || null,
            orderIndex: 0,
            resources: [],
          }],
    })
  }

  if (exams.length > 0) {
    modules.push({
      title: "Exams",
      description: "Course exams and solutions",
      orderIndex: moduleIndex++,
      lessons: exams.map((item, index) => ({
        title: item.resource.title || `Exam ${index + 1}`,
        description: item.resource.description || null,
        orderIndex: index,
        resources: [{
          type: "EXAM" as const,
          title: item.resource.title || `Exam ${index + 1}`,
          url: getResourceUrl(item.resource, siteUid),
          content: null,
          duration: null,
          orderIndex: 0,
        }],
      })),
    })
  }

  // Templates and downloadable resources
  if (templates.length > 0) {
    modules.push({
      title: "Templates & Downloads",
      description: "Downloadable templates and supplementary files",
      orderIndex: moduleIndex++,
      lessons: templates.map((item, index) => {
        // Clean up the title
        let title = item.resource.title || `Download ${index + 1}`
        title = title.replace(/\s*-\s*15\.S21.*$/i, "").trim()

        return {
          title,
          description: item.resource.description || null,
          orderIndex: index,
          resources: [{
            type: getResourceType(item.resource),
            title,
            url: getResourceUrl(item.resource, siteUid),
            content: null,
            duration: null,
            orderIndex: 0,
          }],
        }
      }),
    })
  }

  return modules
}

/**
 * Convert MIT OCW URL to local static file URL
 * e.g., "/courses/15-965-.../abc123_MIT15_965S09_Lec01.pdf" -> "/api/courses/static/{siteUid}/static_resources/abc123_MIT15_965S09_Lec01.pdf"
 */
function convertToLocalUrl(mitUrl: string | undefined, siteUid: string): string {
  if (!mitUrl) return ""

  // Extract filename from the MIT URL
  const filename = mitUrl.split("/").pop()
  if (!filename) return ""

  // Return our local static file endpoint URL
  return `/api/courses/static/${encodeURIComponent(siteUid)}/static_resources/${encodeURIComponent(filename)}`
}

/**
 * Get the best URL for a resource (handles videos, PDFs, etc.)
 */
function getResourceUrl(resource: OCWResource, siteUid: string): string {
  // For videos, prefer YouTube embed URL, fallback to archive.org
  if (resource.youtube_key) {
    return `https://www.youtube.com/embed/${resource.youtube_key}`
  }
  if (resource.archive_url) {
    return resource.archive_url
  }
  // For regular files, use local static endpoint
  return convertToLocalUrl(resource.file, siteUid)
}

function getResourceType(resource: OCWResource): ResourceStructure["type"] {
  const fileType = resource.file_type?.toLowerCase() || ""
  const resourceType = resource.resource_type?.toLowerCase() || ""
  const learningTypes = resource.learning_resource_types?.map(t => t.toLowerCase()) || []

  // Check for video (YouTube or archive.org)
  if (resource.youtube_key || resource.archive_url ||
      fileType.includes("video") || resourceType.includes("video") ||
      learningTypes.some(t => t.includes("video"))) {
    return "VIDEO"
  }
  if (fileType.includes("pdf") || resourceType.includes("document")) {
    return "PDF"
  }
  if (resourceType.includes("exam") || learningTypes.some(t => t.includes("exam"))) {
    return "EXAM"
  }
  if (resourceType.includes("assignment") || learningTypes.some(t => t.includes("assignment"))) {
    return "ASSIGNMENT"
  }
  return "READING"
}

/**
 * Get a summary of all available courses
 */
export function getCourseCatalogue(): Array<{
  folderPath: string
  title: string
  courseNumber: string
  department: string
  term: string
  year: string
  level: string[]
  topics: string[][]
}> {
  const folders = getAvailableCourseFolders()
  const catalogue: Array<{
    folderPath: string
    title: string
    courseNumber: string
    department: string
    term: string
    year: string
    level: string[]
    topics: string[][]
  }> = []

  for (const folder of folders) {
    const dataJsonPath = path.join(folder, "data.json")
    try {
      const metadata: OCWCourseMetadata = JSON.parse(
        fs.readFileSync(dataJsonPath, "utf-8")
      )
      catalogue.push({
        folderPath: folder,
        title: metadata.course_title,
        courseNumber: metadata.primary_course_number,
        department: `MIT ${metadata.department_numbers.join(", ")}`,
        term: metadata.term,
        year: metadata.year,
        level: metadata.level,
        topics: metadata.topics,
      })
    } catch {
      // Skip invalid course
    }
  }

  return catalogue
}

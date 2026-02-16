import { notFound } from "next/navigation"
import Link from "next/link"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { CourseProgress } from "./course-progress"
import { CourseDescription } from "./course-description"
import {
  BookOpen,
  Clock,
  Users,
  ChevronRight,
  PlayCircle,
  FileText,
  Link as LinkIcon,
  GraduationCap,
  ArrowLeft,
  Pencil,
} from "lucide-react"
import { formatDuration } from "@/lib/ocw"

async function getCourse(id: string) {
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

  if (!course) return null

  // Calculate totals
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

  return {
    ...course,
    totalDuration,
    totalLessons,
    totalModules: course.modules.length,
    colonyCount: course._count.colonies,
  }
}

function getResourceIcon(type: string) {
  switch (type) {
    case "VIDEO":
      return <PlayCircle className="h-4 w-4" />
    case "PDF":
      return <FileText className="h-4 w-4" />
    case "LINK":
      return <LinkIcon className="h-4 w-4" />
    default:
      return <FileText className="h-4 w-4" />
  }
}

function getResourceTypeLabel(type: string) {
  switch (type) {
    case "VIDEO":
      return "Video"
    case "PDF":
      return "PDF"
    case "LINK":
      return "Link"
    case "TEXT":
      return "Reading"
    default:
      return type
  }
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [course, session] = await Promise.all([
    getCourse(id),
    getServerSession(authOptions),
  ])

  if (!course) {
    notFound()
  }

  const isOwner = course.isCustom && course.creatorId === session?.user?.id

  // Draft courses are only visible to their creator
  if (course.isCustom && !course.isPublished && !isOwner) {
    notFound()
  }

  return (
    <div className="container py-8 px-4">
      {/* Back Button */}
      <Link
        href="/courses"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Courses
      </Link>

      {/* Course Image */}
      {course.imageUrl && (
        <div className="rounded-xl overflow-hidden mb-8 max-h-64">
          <img
            src={course.imageUrl}
            alt={course.title}
            className="w-full h-64 object-cover"
          />
        </div>
      )}

      {/* Course Header */}
      <div className="grid gap-8 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2">
          <div className="flex items-start gap-3 mb-4">
            {course.courseNumber ? (
              <Badge variant="secondary" className="shrink-0">
                {course.courseNumber}
              </Badge>
            ) : course.isCustom ? (
              <Badge variant="secondary" className="shrink-0 bg-primary/10 text-primary">
                Community Course
              </Badge>
            ) : null}
            {course.difficulty && (
              <Badge variant="outline" className="shrink-0">
                {course.difficulty}
              </Badge>
            )}
            {isOwner && (
              <Link href={`/courses/${course.id}/edit`}>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </Link>
            )}
          </div>
          <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
          {course.department && (
            <p className="text-lg text-muted-foreground mb-4">{course.department}</p>
          )}
          <CourseDescription description={course.description} />
        </div>

        {/* Course Stats Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Course Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">{course.totalModules} Modules</p>
                <p className="text-sm text-muted-foreground">
                  {course.totalLessons} lessons total
                </p>
              </div>
            </div>

            {course.totalDuration > 0 && (
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{formatDuration(course.totalDuration)}</p>
                  <p className="text-sm text-muted-foreground">Total duration</p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">{course.colonyCount} Colonies</p>
                <p className="text-sm text-muted-foreground">Study groups</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              {course.modules.length > 0 && course.modules[0].lessons.length > 0 ? (
                <Button className="w-full" size="lg" asChild>
                  <Link href={`/courses/${course.id}/lessons/${course.modules[0].lessons[0].id}`}>
                    <GraduationCap className="h-4 w-4 mr-2" />
                    Start Learning
                  </Link>
                </Button>
              ) : (
                <Button className="w-full" size="lg" disabled>
                  <GraduationCap className="h-4 w-4 mr-2" />
                  No Lessons Yet
                </Button>
              )}
              <Button variant="outline" className="w-full" asChild>
                <Link href="/colonies">
                  <Users className="h-4 w-4 mr-2" />
                  Join or Create Colony
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Section */}
      <CourseProgress courseId={course.id} />

      {/* Course Content */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Course Content</h2>

        {course.modules.map((module, moduleIndex) => (
          <Card key={module.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">
                    Module {moduleIndex + 1}: {module.title}
                  </CardTitle>
                  {module.description && (
                    <CardDescription className="mt-1">
                      {module.description}
                    </CardDescription>
                  )}
                </div>
                <Badge variant="secondary">
                  {module.lessons.length} lessons
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {module.lessons.map((lesson, lessonIndex) => (
                  <Link
                    key={lesson.id}
                    href={`/courses/${course.id}/lessons/${lesson.id}`}
                    className="group block border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-muted-foreground">
                            {moduleIndex + 1}.{lessonIndex + 1}
                          </span>
                          <h4 className="font-medium truncate">{lesson.title}</h4>
                        </div>
                        {lesson.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {lesson.description}
                          </p>
                        )}

                        {/* Lesson Resources */}
                        {lesson.resources.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {lesson.resources.map((resource) => (
                              <span
                                key={resource.id}
                                className="inline-flex items-center gap-1.5 text-xs bg-muted px-2.5 py-1 rounded-full"
                              >
                                {getResourceIcon(resource.type)}
                                <span>{resource.title || getResourceTypeLabel(resource.type)}</span>
                                {resource.duration && (
                                  <span className="text-muted-foreground">
                                    ({formatDuration(resource.duration)})
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {lesson._count.quizzes > 0 && (
                          <Badge variant="outline" className="text-xs">
                            Quiz
                          </Badge>
                        )}
                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {course.modules.length === 0 && (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No content available</h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            This course doesn&apos;t have any modules yet.
          </p>
        </div>
      )}
    </div>
  )
}

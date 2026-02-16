import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookOpen, Clock, Users, GraduationCap, Plus } from "lucide-react"
import { formatDuration } from "@/lib/ocw"

async function getCourses() {
  const courses = await prisma.course.findMany({
    where: {
      OR: [
        { isCustom: false },
        { isCustom: true, isPublished: true },
      ],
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

  return courses.map((course) => {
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
      id: course.id,
      title: course.title,
      description: course.description,
      department: course.department,
      courseNumber: course.courseNumber,
      difficulty: course.difficulty,
      imageUrl: course.imageUrl,
      isCustom: course.isCustom,
      totalModules: course.modules.length,
      totalLessons,
      totalDuration,
      colonyCount: course._count.colonies,
    }
  })
}

export default async function CoursesPage() {
  const courses = await getCourses()

  return (
    <div className="container py-8 px-4">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Browse Courses</h1>
          <p className="text-muted-foreground">
            Explore courses and start learning
          </p>
        </div>
        <Link href="/courses/create">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Course
          </Button>
        </Link>
      </div>

      {/* Course Stats */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{courses.length}</p>
                <p className="text-sm text-muted-foreground">Available Courses</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {courses.reduce((acc, c) => acc + c.totalLessons, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Total Lessons</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {courses.reduce((acc, c) => acc + c.colonyCount, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Active Colonies</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <Link key={course.id} href={`/courses/${course.id}`}>
            <Card className="h-full group hover:shadow-lg transition-shadow cursor-pointer overflow-hidden">
              {course.imageUrl && (
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={course.imageUrl}
                    alt={course.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between gap-2 mb-2">
                  {course.courseNumber ? (
                    <Badge variant="secondary" className="shrink-0">
                      {course.courseNumber}
                    </Badge>
                  ) : course.isCustom ? (
                    <Badge variant="secondary" className="shrink-0 bg-primary/10 text-primary">
                      Community
                    </Badge>
                  ) : null}
                  {course.difficulty && (
                    <Badge variant="outline" className="shrink-0">
                      {course.difficulty}
                    </Badge>
                  )}
                </div>
                <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">
                  {course.title}
                </CardTitle>
                {course.department && (
                  <CardDescription className="line-clamp-1">
                    {course.department}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {course.description}
                </p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-4 w-4" />
                    <span>{course.totalLessons} lessons</span>
                  </div>
                  {course.totalDuration > 0 && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>{formatDuration(course.totalDuration)}</span>
                    </div>
                  )}
                  {course.colonyCount > 0 && (
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{course.colonyCount} Colonies</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {courses.length === 0 && (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No courses available</h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Run the seed script to populate courses from MIT OpenCourseWare.
          </p>
        </div>
      )}
    </div>
  )
}

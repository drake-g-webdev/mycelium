import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookOpen, Plus, Pencil, Trash2 } from "lucide-react"
import { DeleteCourseButton } from "./delete-course-button"

export default async function MyCoursesPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/login")

  const courses = await prisma.course.findMany({
    where: {
      creatorId: session.user.id,
      isCustom: true,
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
    orderBy: { updatedAt: "desc" },
  })

  const coursesWithStats = courses.map((course) => {
    let totalLessons = 0
    let totalResources = 0
    course.modules.forEach((m) => {
      totalLessons += m.lessons.length
      m.lessons.forEach((l) => {
        totalResources += l.resources.length
      })
    })
    return {
      id: course.id,
      title: course.title,
      description: course.description,
      difficulty: course.difficulty,
      isPublished: course.isPublished,
      totalModules: course.modules.length,
      totalLessons,
      totalResources,
      updatedAt: course.updatedAt,
    }
  })

  return (
    <div className="container py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Courses</h1>
          <p className="text-muted-foreground">
            Manage your custom courses
          </p>
        </div>
        <Link href="/courses/create">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Course
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {coursesWithStats.map((course) => (
          <Card key={course.id} className="h-full flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between gap-2 mb-2">
                <Badge variant={course.isPublished ? "default" : "secondary"}>
                  {course.isPublished ? "Published" : "Draft"}
                </Badge>
                {course.difficulty && (
                  <Badge variant="outline">{course.difficulty}</Badge>
                )}
              </div>
              <CardTitle className="line-clamp-2">{course.title}</CardTitle>
              <CardDescription className="line-clamp-2">
                {course.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between">
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                <span>{course.totalModules} chapters</span>
                <span>{course.totalLessons} lessons</span>
                <span>{course.totalResources} resources</span>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/courses/${course.id}`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    View
                  </Button>
                </Link>
                <Link href={`/courses/${course.id}/edit`}>
                  <Button variant="outline" size="icon" className="h-9 w-9">
                    <Pencil className="h-4 w-4" />
                  </Button>
                </Link>
                <DeleteCourseButton courseId={course.id} courseTitle={course.title} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {coursesWithStats.length === 0 && (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No courses yet</h3>
          <p className="text-muted-foreground text-sm mb-4">
            Create your first course to start sharing knowledge.
          </p>
          <Link href="/courses/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Course
            </Button>
          </Link>
        </div>
      )}
    </div>
  )
}

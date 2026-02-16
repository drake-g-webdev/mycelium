import { notFound } from "next/navigation"
import Link from "next/link"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ResourceViewer } from "@/components/course/resource-viewer"
import { QuizSection } from "@/components/course/quiz-section"
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CheckCircle2,
} from "lucide-react"
import { LessonActions } from "./lesson-actions"
import { LessonNotes } from "@/components/course/lesson-notes"

async function getLesson(lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      resources: {
        orderBy: { orderIndex: "asc" },
      },
      module: {
        include: {
          course: true,
          lessons: {
            orderBy: { orderIndex: "asc" },
            select: { id: true, title: true, orderIndex: true },
          },
        },
      },
      _count: {
        select: { quizzes: true },
      },
    },
  })

  return lesson
}

async function getUserProgress(userId: string, lessonId: string) {
  const progress = await prisma.progress.findUnique({
    where: {
      userId_lessonId: {
        userId,
        lessonId,
      },
    },
  })
  return progress
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>
}) {
  const { id: courseId, lessonId } = await params
  const lesson = await getLesson(lessonId)

  if (!lesson || lesson.module.course.id !== courseId) {
    notFound()
  }

  const session = await getServerSession(authOptions)
  const progress = session?.user?.id
    ? await getUserProgress(session.user.id, lessonId)
    : null

  const isCreator = lesson.module.course.isCustom && lesson.module.course.creatorId === session?.user?.id

  // Find previous and next lessons
  const currentIndex = lesson.module.lessons.findIndex((l) => l.id === lessonId)
  const prevLesson = currentIndex > 0 ? lesson.module.lessons[currentIndex - 1] : null
  const nextLesson =
    currentIndex < lesson.module.lessons.length - 1
      ? lesson.module.lessons[currentIndex + 1]
      : null

  return (
    <div className="container py-8 px-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/courses" className="hover:text-foreground">
          Courses
        </Link>
        <span>/</span>
        <Link
          href={`/courses/${courseId}`}
          className="hover:text-foreground truncate max-w-[200px]"
        >
          {lesson.module.course.title}
        </Link>
        <span>/</span>
        <span className="truncate max-w-[200px]">{lesson.title}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-4">
        {/* Main content area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Lesson header */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">
                Module {lesson.module.orderIndex + 1}
              </Badge>
              {progress?.completed && (
                <Badge variant="default" className="gap-1 bg-green-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Completed
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold mb-2">{lesson.title}</h1>
            {/* Only show description in header if it's short and we have resources */}
            {lesson.description && lesson.resources.length > 0 && lesson.description.length < 300 && (
              <p className="text-muted-foreground">{lesson.description}</p>
            )}
          </div>

          {/* Resource viewer */}
          <LessonActions
            lessonId={lessonId}
            resources={lesson.resources}
            description={lesson.description}
            isCompleted={progress?.completed ?? false}
            isLoggedIn={!!session?.user}
          />

          {/* Lesson navigation */}
          <div className="flex items-center justify-between pt-4 border-t">
            {prevLesson ? (
              <Link href={`/courses/${courseId}/lessons/${prevLesson.id}`}>
                <Button variant="outline" className="gap-2">
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous:</span>
                  <span className="truncate max-w-[150px]">{prevLesson.title}</span>
                </Button>
              </Link>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <Link href={`/courses/${courseId}/lessons/${nextLesson.id}`}>
                <Button variant="outline" className="gap-2">
                  <span className="hidden sm:inline">Next:</span>
                  <span className="truncate max-w-[150px]">{nextLesson.title}</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href={`/courses/${courseId}`}>
                <Button className="gap-2">
                  Back to Course
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Module lessons */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Module {lesson.module.orderIndex + 1}</CardTitle>
              <p className="text-sm text-muted-foreground">{lesson.module.title}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {lesson.module.lessons.map((l, index) => (
                  <Link
                    key={l.id}
                    href={`/courses/${courseId}/lessons/${l.id}`}
                    className={`flex items-center gap-2 p-2 rounded-md text-sm hover:bg-muted transition-colors ${
                      l.id === lessonId ? "bg-muted font-medium" : ""
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-muted-foreground/20 flex items-center justify-center text-xs">
                      {index + 1}
                    </span>
                    <span className="truncate">{l.title}</span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quiz Section */}
          <QuizSection lessonId={lessonId} isLoggedIn={!!session?.user} isCreator={isCreator} />

          {/* Notes Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">My Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <LessonNotes lessonId={lessonId} isLoggedIn={!!session?.user} />
            </CardContent>
          </Card>

          {/* Back to course */}
          <Button variant="outline" className="w-full" asChild>
            <Link href={`/courses/${courseId}`}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Course
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

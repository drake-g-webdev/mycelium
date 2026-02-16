import { getServerSession } from "next-auth"
import { redirect, notFound } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { CourseBuilder } from "../../create/course-builder"
import type { InitialCourseData } from "../../create/course-builder"

export default async function EditCoursePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/login")

  const { id } = await params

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
            },
          },
        },
      },
    },
  })

  if (!course) notFound()
  if (!course.isCustom || course.creatorId !== session.user.id) {
    redirect(`/courses/${id}`)
  }

  const initialCourse: InitialCourseData = {
    id: course.id,
    title: course.title,
    description: course.description,
    department: course.department,
    difficulty: course.difficulty,
    imageUrl: course.imageUrl,
    modules: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      orderIndex: m.orderIndex,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description,
        orderIndex: l.orderIndex,
        resources: l.resources.map((r) => ({
          id: r.id,
          title: r.title,
          type: r.type,
          url: r.url,
          content: r.content,
          duration: r.duration,
          orderIndex: r.orderIndex,
        })),
      })),
    })),
  }

  return (
    <div className="container py-8 px-4 max-w-4xl">
      <CourseBuilder initialCourse={initialCourse} />
    </div>
  )
}

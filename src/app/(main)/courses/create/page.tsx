import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { CourseBuilder } from "./course-builder"

export default async function CreateCoursePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/login")

  return (
    <div className="container py-8 px-4 max-w-4xl">
      <CourseBuilder />
    </div>
  )
}

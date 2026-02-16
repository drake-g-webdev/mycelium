import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, Plus, Search, ArrowRight, BookOpen, Crown } from "lucide-react"
import { ColonyActions } from "./colony-actions"

async function getUserColonies(userId: string) {
  const colonies = await prisma.colony.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          courseNumber: true,
        },
      },
      _count: {
        select: { members: true },
      },
      members: {
        where: { userId },
        select: { role: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return colonies.map((colony) => ({
    ...colony,
    memberCount: colony._count.members,
    userRole: colony.members[0]?.role,
    _count: undefined,
    members: undefined,
  }))
}

async function getCourses() {
  return prisma.course.findMany({
    where: {
      OR: [
        { isCustom: false },
        { isCustom: true, isPublished: true },
      ],
    },
    select: {
      id: true,
      title: true,
      courseNumber: true,
    },
    orderBy: { title: "asc" },
  })
}

export default async function ColoniesPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const [myColonies, courses] = await Promise.all([
    getUserColonies(session.user.id),
    getCourses(),
  ])

  return (
    <div className="container py-8 px-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Colonies</h1>
          <p className="text-muted-foreground">
            Your learning communities and study groups
          </p>
        </div>
        <ColonyActions courses={courses} />
      </div>

      {myColonies.length === 0 ? (
        /* Empty State */
        <Card className="mb-8">
          <CardContent className="py-12">
            <div className="text-center max-w-md mx-auto">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No Colonies Yet</h3>
              <p className="text-muted-foreground mb-6">
                Colonies are private learning groups where you can study together,
                track progress, and discuss course content with peers.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/courses">
                  <Button variant="outline" className="gap-2">
                    Browse Courses
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Colonies Grid */
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          {myColonies.map((colony) => (
            <Link key={colony.id} href={`/colonies/${colony.id}`}>
              <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="line-clamp-1">{colony.name}</CardTitle>
                      <CardDescription className="line-clamp-1">
                        {colony.course.courseNumber} - {colony.course.title}
                      </CardDescription>
                    </div>
                    {colony.userRole === "ADMIN" && (
                      <Badge variant="secondary" className="gap-1 shrink-0">
                        <Crown className="h-3 w-3" />
                        Admin
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {colony.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                      {colony.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{colony.memberCount} members</span>
                    </div>
                    {colony.isPrivate && (
                      <Badge variant="outline" className="text-xs">
                        Private
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* How Colonies Work */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold mb-6">How Colonies Work</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">Choose a Course</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Create a Colony around any MIT OCW course. All members will work through the same material.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">Invite Members</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Share your invite code with friends, classmates, or anyone who wants to learn together.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                <Search className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-base">Learn Together</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Track progress as a group, discuss in chat, and join audio rooms for deeper conversations.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

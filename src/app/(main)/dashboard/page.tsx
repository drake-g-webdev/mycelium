import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookOpen, Users, Clock, Trophy, ArrowRight, PlayCircle } from "lucide-react"
import { formatDuration } from "@/lib/ocw"

async function getUserStats(userId: string) {
  // Get user's progress records
  const progress = await prisma.progress.findMany({
    where: { userId },
    include: {
      lesson: {
        include: {
          module: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  courseNumber: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: { lastAccessedAt: "desc" },
  })

  // Get user's colonies
  const colonies = await prisma.colonyMember.findMany({
    where: { userId },
    include: {
      colony: {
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
        },
      },
    },
    orderBy: { joinedAt: "desc" },
    take: 5,
  })

  // Get quiz attempts
  const quizAttempts = await prisma.quizAttempt.count({
    where: { userId },
  })

  // Calculate stats
  const totalTimeSpent = progress.reduce((acc, p) => acc + p.timeSpent, 0)
  const completedLessons = progress.filter((p) => p.completed).length

  // Get unique courses with progress
  const coursesInProgress = new Set(
    progress.map((p) => p.lesson.module.course.id)
  )

  // Get recently accessed lessons (not completed)
  const recentProgress = progress
    .filter((p) => !p.completed)
    .slice(0, 3)

  // Get recently completed lessons
  const recentlyCompleted = progress
    .filter((p) => p.completed)
    .slice(0, 3)

  return {
    coursesInProgress: coursesInProgress.size,
    coloniesCount: colonies.length,
    totalTimeSpent,
    quizzesCompleted: quizAttempts,
    completedLessons,
    recentProgress,
    recentlyCompleted,
    colonies: colonies.map((m) => ({
      ...m.colony,
      memberCount: m.colony._count.members,
      role: m.role,
    })),
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const stats = await getUserStats(session.user.id)

  const statCards = [
    {
      title: "Courses in Progress",
      value: stats.coursesInProgress.toString(),
      description: "Active courses",
      icon: BookOpen,
    },
    {
      title: "My Colonies",
      value: stats.coloniesCount.toString(),
      description: "Learning groups",
      icon: Users,
    },
    {
      title: "Study Time",
      value: stats.totalTimeSpent > 0 ? formatDuration(stats.totalTimeSpent) : "0h",
      description: "All time",
      icon: Clock,
    },
    {
      title: "Lessons Completed",
      value: stats.completedLessons.toString(),
      description: "All time",
      icon: Trophy,
    },
  ]

  return (
    <div className="container py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome back, {session.user.name?.split(" ")[0] || "Learner"}!</h1>
        <p className="text-muted-foreground mt-1">
          Track your progress and continue learning
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Continue Learning */}
        <Card>
          <CardHeader>
            <CardTitle>Continue Learning</CardTitle>
            <CardDescription>Pick up where you left off</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentProgress.length > 0 ? (
              <div className="space-y-4">
                {stats.recentProgress.map((progress) => (
                  <Link
                    key={progress.id}
                    href={`/courses/${progress.lesson.module.course.id}/lessons/${progress.lessonId}`}
                    className="group flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <PlayCircle className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate group-hover:text-primary transition-colors">
                        {progress.lesson.title}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {progress.lesson.module.course.courseNumber} - {progress.lesson.module.course.title}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                  </Link>
                ))}
                <Link href="/courses">
                  <Button variant="outline" className="w-full">
                    Browse All Courses
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  You haven&apos;t started any courses yet.
                </p>
                <Link href="/courses">
                  <Button>Browse Courses</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Colonies */}
        <Card>
          <CardHeader>
            <CardTitle>My Colonies</CardTitle>
            <CardDescription>Your learning communities</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.colonies.length > 0 ? (
              <div className="space-y-4">
                {stats.colonies.slice(0, 3).map((colony) => (
                  <Link
                    key={colony.id}
                    href={`/colonies/${colony.id}`}
                    className="group flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate group-hover:text-primary transition-colors">
                          {colony.name}
                        </p>
                        {colony.role === "ADMIN" && (
                          <Badge variant="secondary" className="text-xs">Admin</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {colony.course.courseNumber} • {colony.memberCount} members
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                  </Link>
                ))}
                <Link href="/colonies">
                  <Button variant="outline" className="w-full">
                    View All Colonies
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  You&apos;re not part of any Colonies yet.
                </p>
                <Link href="/colonies">
                  <Button>Join or Create a Colony</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recently Completed */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recently Completed</CardTitle>
            <CardDescription>Keep up the great work!</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentlyCompleted.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-3">
                {stats.recentlyCompleted.map((progress) => (
                  <div
                    key={progress.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                      <Trophy className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">
                        {progress.lesson.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {progress.lesson.module.course.courseNumber}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Complete lessons to see your achievements here!
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

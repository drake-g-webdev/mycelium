import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Calendar, Mail, BookOpen, Users, Trophy, Clock } from "lucide-react"
import { ProfileForm } from "./profile-form"
import { formatDuration } from "@/lib/ocw"

async function getUserStats(userId: string) {
  // Completed lessons count
  const completedLessons = await prisma.progress.count({
    where: { userId, completed: true },
  })

  // Total time spent across all lessons
  const timeAgg = await prisma.progress.aggregate({
    where: { userId },
    _sum: { timeSpent: true },
  })
  const totalTimeSpent = timeAgg._sum.timeSpent || 0

  // Colonies joined
  const coloniesJoined = await prisma.colonyMember.count({
    where: { userId },
  })

  // Quizzes passed (score >= passing score)
  const quizAttempts = await prisma.quizAttempt.findMany({
    where: { userId },
    include: { quiz: { select: { passingScore: true } } },
  })
  const quizzesPassed = quizAttempts.filter(
    (a) => a.score >= a.quiz.passingScore
  ).length

  // Courses created
  const coursesCreated = await prisma.course.count({
    where: { creatorId: userId, isCustom: true },
  })

  // User join date
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { createdAt: true },
  })

  return {
    completedLessons,
    totalTimeSpent,
    coloniesJoined,
    quizzesPassed,
    coursesCreated,
    joinDate: user?.createdAt ?? new Date(),
  }
}

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const stats = await getUserStats(session.user.id)

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const joinDateFormatted = stats.joinDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

  return (
    <div className="container py-8 px-4 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Profile</h1>

      <div className="grid gap-6">
        {/* Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle>Your Profile</CardTitle>
            <CardDescription>
              Manage your account information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-6">
              <Avatar className="h-20 w-20">
                <AvatarImage src={session.user.image || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {getInitials(session.user.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{session.user.name}</h2>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{session.user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {joinDateFormatted}</span>
                </div>
              </div>
            </div>

            <Separator />

            <ProfileForm
              initialName={session.user.name || ""}
              email={session.user.email || ""}
            />
          </CardContent>
        </Card>

        {/* Stats Card */}
        <Card>
          <CardHeader>
            <CardTitle>Learning Stats</CardTitle>
            <CardDescription>
              Your progress and achievements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completedLessons}</p>
                  <p className="text-sm text-muted-foreground">Lessons Completed</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.coloniesJoined}</p>
                  <p className="text-sm text-muted-foreground">Colonies Joined</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Trophy className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.quizzesPassed}</p>
                  <p className="text-sm text-muted-foreground">Quizzes Passed</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {stats.totalTimeSpent > 0 ? formatDuration(stats.totalTimeSpent) : "0m"}
                  </p>
                  <p className="text-sm text-muted-foreground">Study Time</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Badges Card */}
        <Card>
          <CardHeader>
            <CardTitle>Badges & Achievements</CardTitle>
            <CardDescription>
              Unlock badges by completing courses and activities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="py-2 px-4">
                <span className="mr-2">&#x1F423;</span>
                New Learner
              </Badge>
              <Badge variant="outline" className={`py-2 px-4 ${stats.completedLessons === 0 ? "opacity-50" : ""}`}>
                <span className="mr-2">{stats.completedLessons > 0 ? "\u2705" : "\uD83D\uDD12"}</span>
                First Lesson
              </Badge>
              <Badge variant="outline" className={`py-2 px-4 ${stats.coloniesJoined === 0 ? "opacity-50" : ""}`}>
                <span className="mr-2">{stats.coloniesJoined > 0 ? "\uD83D\uDC1D" : "\uD83D\uDD12"}</span>
                Colony Member
              </Badge>
              <Badge variant="outline" className={`py-2 px-4 ${stats.quizzesPassed === 0 ? "opacity-50" : ""}`}>
                <span className="mr-2">{stats.quizzesPassed > 0 ? "\uD83C\uDFC6" : "\uD83D\uDD12"}</span>
                Quiz Master
              </Badge>
              <Badge variant="outline" className={`py-2 px-4 ${stats.coursesCreated === 0 ? "opacity-50" : ""}`}>
                <span className="mr-2">{stats.coursesCreated > 0 ? "\u270F\uFE0F" : "\uD83D\uDD12"}</span>
                Course Creator
              </Badge>
              <Badge variant="outline" className={`py-2 px-4 ${stats.completedLessons < 10 ? "opacity-50" : ""}`}>
                <span className="mr-2">{stats.completedLessons >= 10 ? "\uD83D\uDD25" : "\uD83D\uDD12"}</span>
                10 Lessons
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

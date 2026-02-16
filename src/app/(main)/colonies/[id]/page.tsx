import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  Users,
  BookOpen,
  Crown,
  ArrowLeft,
  MessageSquare,
  Mic,
} from "lucide-react"
import { ColonyDetailActions } from "./colony-detail-actions"
import { AudioRoomsSection } from "./audio-rooms"
import { ColonyChat } from "./colony-chat"

async function getColony(colonyId: string, userId: string) {
  const colony = await prisma.colony.findUnique({
    where: { id: colonyId },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          courseNumber: true,
          department: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { joinedAt: "asc" },
      },
      messages: {
        take: 50,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
      },
      audioRooms: {
        where: { isLive: true },
      },
    },
  })

  if (!colony) return null

  // Check if user is a member
  const userMembership = colony.members.find((m) => m.user.id === userId)

  return {
    ...colony,
    userRole: userMembership?.role ?? null,
    isMember: !!userMembership,
  }
}

export default async function ColonyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const { id } = await params
  const colony = await getColony(id, session.user.id)

  if (!colony) {
    notFound()
  }

  // If private and not a member, show access denied
  if (colony.isPrivate && !colony.isMember) {
    return (
      <div className="container py-8 px-4">
        <div className="max-w-md mx-auto text-center">
          <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Private Colony</h1>
          <p className="text-muted-foreground mb-6">
            This Colony is private. You need an invite code to join.
          </p>
          <Link href="/colonies">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to My Colonies
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const admins = colony.members.filter((m) => m.role === "ADMIN")
  const regularMembers = colony.members.filter((m) => m.role === "MEMBER")

  return (
    <div className="container py-8 px-4">
      {/* Back Button */}
      <Link
        href="/colonies"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to My Colonies
      </Link>

      <div className="grid gap-8 lg:grid-cols-4">
        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Colony Header */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl font-bold">{colony.name}</h1>
              {colony.isPrivate && (
                <Badge variant="outline">Private</Badge>
              )}
            </div>
            <Link
              href={`/courses/${colony.course.id}`}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {colony.course.courseNumber} - {colony.course.title}
            </Link>
            {colony.description && (
              <p className="text-muted-foreground mt-2">{colony.description}</p>
            )}
          </div>

          {/* Invite Code */}
          {colony.isMember && (
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Invite Code</p>
                    <p className="text-2xl font-mono font-bold tracking-wider">
                      {colony.inviteCode}
                    </p>
                  </div>
                  <ColonyDetailActions
                    colonyId={colony.id}
                    colonyName={colony.name}
                    colonyDescription={colony.description}
                    colonyIsPrivate={colony.isPrivate}
                    inviteCode={colony.inviteCode}
                    isAdmin={colony.userRole === "ADMIN"}
                    isMember={colony.isMember}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Chat Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Colony Chat
              </CardTitle>
              <CardDescription>
                Discuss course content with your fellow learners
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ColonyChat
                colonyId={colony.id}
                userId={session.user.id}
                isMember={colony.isMember}
              />
            </CardContent>
          </Card>

          {/* Audio Rooms Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mic className="h-5 w-5" />
                Audio Rooms
              </CardTitle>
              <CardDescription>
                Join voice discussions with your Colony
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AudioRoomsSection
                colonyId={colony.id}
                userId={session.user.id}
                isMember={colony.isMember}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Course Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Course</CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href={`/courses/${colony.course.id}`}
                className="group flex items-start gap-3"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium group-hover:text-primary transition-colors line-clamp-2">
                    {colony.course.title}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {colony.course.courseNumber}
                  </p>
                </div>
              </Link>
              <Button className="w-full mt-4" asChild>
                <Link href={`/courses/${colony.course.id}`}>
                  View Course
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Members Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                Members
                <Badge variant="secondary">{colony.members.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Admins */}
                {admins.map((member) => (
                  <div key={member.id} className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <div className="h-full w-full bg-primary/20 flex items-center justify-center text-xs font-medium">
                        {member.user.name?.charAt(0) || member.user.email.charAt(0)}
                      </div>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {member.user.name || member.user.email}
                      </p>
                    </div>
                    <Crown className="h-4 w-4 text-amber-500" />
                  </div>
                ))}

                {admins.length > 0 && regularMembers.length > 0 && (
                  <Separator />
                )}

                {/* Regular Members */}
                {regularMembers.slice(0, 5).map((member) => (
                  <div key={member.id} className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <div className="h-full w-full bg-muted flex items-center justify-center text-xs font-medium">
                        {member.user.name?.charAt(0) || member.user.email.charAt(0)}
                      </div>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">
                        {member.user.name || member.user.email}
                      </p>
                    </div>
                  </div>
                ))}

                {regularMembers.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center">
                    +{regularMembers.length - 5} more members
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

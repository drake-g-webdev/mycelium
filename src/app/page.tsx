import Link from "next/link"
import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { Navbar } from "@/components/layout/navbar"
import { Button } from "@/components/ui/button"
import { MyceliumLogo } from "@/components/ui/mycelium-logo"
import { BookOpen, Users, Headphones, Brain, ArrowRight, CheckCircle, Network } from "lucide-react"

const features = [
  {
    icon: BookOpen,
    title: "MIT OCW Courses",
    description: "Access structured courses from MIT OpenCourseWare with progress tracking and organized learning paths.",
  },
  {
    icon: Users,
    title: "Learning Colonies",
    description: "Form private study groups with friends. Track progress together, share notes, and stay accountable.",
  },
  {
    icon: Headphones,
    title: "Audio Rooms",
    description: "Clubhouse-style voice rooms for real-time discussions, study sessions, and office hours.",
  },
  {
    icon: Brain,
    title: "Smart Quizzes",
    description: "AI-generated quizzes from course content. Test your understanding and reinforce learning.",
  },
]

const benefits = [
  "Track your progress through MIT courses",
  "Learn together with accountability partners",
  "Discuss concepts in real-time voice rooms",
  "Auto-generated quizzes from lecture content",
  "Free access to world-class education",
]

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 md:py-32 mycelium-bg">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background" />
          <div className="container relative px-4">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm mb-6">
                <Network className="h-4 w-4 text-primary" />
                <span className="text-primary font-medium">Powered by MIT OpenCourseWare</span>
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
                Learn Together,{" "}
                <span className="text-primary">Grow Together</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground md:text-xl">
                Transform MIT OpenCourseWare into a social learning experience.
                Form study groups, track progress, and discuss concepts in real-time.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/register">
                  <Button size="lg" className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/courses">
                  <Button size="lg" variant="outline" className="border-primary/50 hover:bg-primary/10">
                    Browse Courses
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/30">
          <div className="container px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Everything You Need to Learn</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                We&apos;ve built the tools to make self-paced learning more engaging,
                social, and effective.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon
                return (
                  <div
                    key={feature.title}
                    className="relative group rounded-xl border border-primary/20 bg-background p-6 hover:shadow-lg hover:border-primary/40 transition-all card-glow"
                  >
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 mycelium-bg">
          <div className="container px-4">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <div>
                <h2 className="text-3xl font-bold mb-6">
                  Why Learn with MyCelium?
                </h2>
                <p className="text-muted-foreground mb-8">
                  Self-paced learning is powerful, but it can be lonely. MyCelium
                  brings the social elements of a classroom to online learning,
                  while keeping the flexibility you need.
                </p>
                <ul className="space-y-4">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div className="aspect-video rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/30 flex items-center justify-center">
                  <div className="text-center p-8">
                    <MyceliumLogo size="lg" className="mx-auto mb-4" />
                    <p className="text-lg font-medium">Join the Network</p>
                    <p className="text-sm text-muted-foreground">
                      Connect with learners on the same journey
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-yellow-500 to-amber-500 text-black">
          <div className="container px-4 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Start Learning?</h2>
            <p className="mb-8 opacity-80 max-w-xl mx-auto">
              Join thousands of learners using MyCelium to master new skills together.
              It&apos;s completely free to get started.
            </p>
            <Link href="/register">
              <Button size="lg" variant="secondary" className="gap-2 bg-black text-yellow-400 hover:bg-black/90">
                Create Your Account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-primary/20 py-8 bg-background">
          <div className="container px-4">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center space-x-2">
                <MyceliumLogo size="sm" />
                <span className="font-semibold">MyCelium</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Built with MIT OpenCourseWare content under CC BY-NC-SA license.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

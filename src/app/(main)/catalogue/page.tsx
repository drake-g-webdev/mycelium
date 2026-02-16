"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  BookOpen,
  Download,
  Check,
  Search,
  Filter,
  GraduationCap,
  Building2,
  Calendar,
  Loader2,
  RefreshCw,
  Trash2
} from "lucide-react"

interface CatalogCourse {
  id: string
  folderPath: string
  title: string
  courseNumber: string
  department: string
  term: string
  year: string
  level: string[]
  topics: string[]
  isImported: boolean
}

interface CatalogueResponse {
  courses: CatalogCourse[]
  total: number
  imported: number
}

export default function CataloguePage() {
  const [courses, setCourses] = useState<CatalogCourse[]>([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [showImported, setShowImported] = useState(true)
  const [stats, setStats] = useState({ total: 0, imported: 0 })

  useEffect(() => {
    fetchCatalogue()
  }, [])

  async function fetchCatalogue() {
    try {
      setLoading(true)
      const response = await fetch("/api/courses/catalogue")
      const data: CatalogueResponse = await response.json()
      setCourses(data.courses)
      setStats({ total: data.total, imported: data.imported })
    } catch (error) {
      console.error("Failed to fetch catalogue:", error)
    } finally {
      setLoading(false)
    }
  }

  async function importCourse(folderPath: string, courseId: string) {
    try {
      setImporting(courseId)
      const response = await fetch("/api/courses/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderPath }),
      })

      if (response.ok) {
        // Update local state
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId ? { ...c, isImported: true } : c
          )
        )
        setStats((prev) => ({ ...prev, imported: prev.imported + 1 }))
      } else {
        const error = await response.json()
        console.error("Import failed:", error)
      }
    } catch (error) {
      console.error("Import error:", error)
    } finally {
      setImporting(null)
    }
  }

  async function deleteCourse(courseId: string) {
    try {
      setDeleting(courseId)
      const response = await fetch(`/api/courses/import?ocwId=${encodeURIComponent(courseId)}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId ? { ...c, isImported: false } : c
          )
        )
        setStats((prev) => ({ ...prev, imported: prev.imported - 1 }))
      } else {
        const error = await response.json()
        console.error("Delete failed:", error)
      }
    } catch (error) {
      console.error("Delete error:", error)
    } finally {
      setDeleting(null)
    }
  }

  async function reimportCourse(folderPath: string, courseId: string) {
    await deleteCourse(courseId)
    await importCourse(folderPath, courseId)
  }

  async function importAll() {
    const unimported = courses.filter((c) => !c.isImported)
    for (const course of unimported) {
      await importCourse(course.folderPath, course.id)
    }
  }

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.courseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.topics.some((t) =>
        t.toLowerCase().includes(searchTerm.toLowerCase())
      )

    const matchesFilter = showImported || !course.isImported

    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Course Catalogue</h1>
        <p className="text-muted-foreground">
          Browse and import MIT OpenCourseWare materials
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">
                  Available Courses
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-lg">
                <Check className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.imported}</p>
                <p className="text-sm text-muted-foreground">
                  Imported Courses
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-yellow-500/10 rounded-lg">
                <Download className="h-6 w-6 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats.total - stats.imported}
                </p>
                <p className="text-sm text-muted-foreground">Ready to Import</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses by title, number, or topic..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant={showImported ? "outline" : "default"}
          onClick={() => setShowImported(!showImported)}
          className="gap-2"
        >
          <Filter className="h-4 w-4" />
          {showImported ? "Show All" : "Hide Imported"}
        </Button>
        {stats.total > stats.imported && (
          <Button onClick={importAll} className="gap-2">
            <Download className="h-4 w-4" />
            Import All ({stats.total - stats.imported})
          </Button>
        )}
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <Card
            key={course.id}
            className={course.isImported ? "border-green-500/30" : ""}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <Badge variant="outline" className="mb-2">
                  {course.courseNumber}
                </Badge>
                {course.isImported && (
                  <Badge className="bg-green-500/10 text-green-500 border-green-500/30">
                    <Check className="h-3 w-3 mr-1" />
                    Imported
                  </Badge>
                )}
              </div>
              <CardTitle className="text-lg leading-tight line-clamp-2">
                {course.title}
              </CardTitle>
              <CardDescription className="line-clamp-2">
                {course.department}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>{course.department}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {course.term} {course.year}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>{course.level.join(", ")}</span>
                </div>

                {course.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {course.topics.slice(0, 4).map((topic, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {topic}
                      </Badge>
                    ))}
                    {course.topics.length > 4 && (
                      <Badge variant="secondary" className="text-xs">
                        +{course.topics.length - 4}
                      </Badge>
                    )}
                  </div>
                )}

                <div className="pt-3 space-y-2">
                  {course.isImported ? (
                    <>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() =>
                          (window.location.href = `/courses?search=${encodeURIComponent(course.title)}`)
                        }
                      >
                        <BookOpen className="h-4 w-4 mr-2" />
                        View Course
                      </Button>
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => reimportCourse(course.folderPath, course.id)}
                          disabled={deleting === course.id || importing === course.id}
                        >
                          {(deleting === course.id || importing === course.id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <RefreshCw className="h-4 w-4 mr-1" />
                              Re-import
                            </>
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteCourse(course.id)}
                          disabled={deleting === course.id}
                        >
                          {deleting === course.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() =>
                        importCourse(course.folderPath, course.id)
                      }
                      disabled={importing === course.id}
                    >
                      {importing === course.id ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-2" />
                          Import Course
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredCourses.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No courses found</h3>
          <p className="text-muted-foreground">
            {searchTerm
              ? "Try adjusting your search terms"
              : "No course materials have been added to the courses folder yet"}
          </p>
        </div>
      )}
    </div>
  )
}

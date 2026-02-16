"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, BookOpen, FileText, Users, Loader2, Lock } from "lucide-react"
import * as VisuallyHidden from "@radix-ui/react-visually-hidden"

interface CourseResult {
  id: string
  title: string
  courseNumber: string
  department: string
}

interface LessonResult {
  id: string
  title: string
  module: {
    course: {
      id: string
      title: string
    }
  }
}

interface ColonyResult {
  id: string
  name: string
  isPrivate: boolean
  course: {
    title: string
  }
}

interface SearchResults {
  courses: CourseResult[]
  lessons: LessonResult[]
  colonies: ColonyResult[]
}

export function GlobalSearch() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResults>({ courses: [], lessons: [], colonies: [] })
  const [loading, setLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Build a flat list of all results for keyboard navigation
  const allItems: { type: string; url: string; label: string }[] = []
  results.courses.forEach((c) =>
    allItems.push({ type: "course", url: `/courses/${c.id}`, label: c.title })
  )
  results.lessons.forEach((l) =>
    allItems.push({ type: "lesson", url: `/courses/${l.module.course.id}/lessons/${l.id}`, label: l.title })
  )
  results.colonies.forEach((c) =>
    allItems.push({ type: "colony", url: `/colonies/${c.id}`, label: c.name })
  )

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Focus input when dialog opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0)
    } else {
      setQuery("")
      setResults({ courses: [], lessons: [], colonies: [] })
      setSelectedIndex(0)
    }
  }, [open])

  // Debounced search
  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults({ courses: [], lessons: [], colonies: [] })
      setLoading(false)
      return
    }

    // Cancel previous request
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      })
      if (res.ok) {
        const data = await res.json()
        setResults(data)
        setSelectedIndex(0)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => search(query), 250)
    return () => clearTimeout(timer)
  }, [query, search])

  function navigate(url: string) {
    setOpen(false)
    router.push(url)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => Math.min(prev + 1, allItems.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (allItems[selectedIndex]) {
        navigate(allItems[selectedIndex].url)
      }
    }
  }

  const hasResults = allItems.length > 0
  const noResults = query.length >= 2 && !loading && !hasResults

  // Track the running index for keyboard navigation highlighting
  let itemIndex = -1

  return (
    <>
      {/* Search trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="hidden md:flex items-center gap-2 h-9 w-64 rounded-md border border-input bg-transparent px-3 py-1 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search...</span>
        <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">&#8984;</span>K
        </kbd>
      </button>

      {/* Mobile search button */}
      <button
        onClick={() => setOpen(true)}
        className="md:hidden flex items-center justify-center h-9 w-9 rounded-md hover:bg-accent transition-colors"
        aria-label="Search"
      >
        <Search className="h-5 w-5 text-muted-foreground" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden top-[20%] translate-y-0">
          <VisuallyHidden.Root>
            <DialogTitle>Search</DialogTitle>
          </VisuallyHidden.Root>

          {/* Search input */}
          <div className="flex items-center border-b px-4">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search courses, lessons, colonies..."
              className="flex-1 h-12 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0" />}
          </div>

          {/* Results */}
          <div className="max-h-80 overflow-y-auto">
            {query.length < 2 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Type at least 2 characters to search
              </div>
            )}

            {noResults && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No results for &ldquo;{query}&rdquo;
              </div>
            )}

            {/* Courses */}
            {results.courses.length > 0 && (
              <div className="px-2 py-2">
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Courses</p>
                {results.courses.map((course) => {
                  itemIndex++
                  const idx = itemIndex
                  return (
                    <button
                      key={course.id}
                      onClick={() => navigate(`/courses/${course.id}`)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center gap-3 w-full rounded-md px-2 py-2 text-sm text-left transition-colors ${
                        selectedIndex === idx ? "bg-accent text-accent-foreground" : ""
                      }`}
                    >
                      <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{course.title}</p>
                        <p className="text-xs text-muted-foreground">{course.courseNumber} &middot; {course.department}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Lessons */}
            {results.lessons.length > 0 && (
              <div className="px-2 py-2">
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Lessons</p>
                {results.lessons.map((lesson) => {
                  itemIndex++
                  const idx = itemIndex
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => navigate(`/courses/${lesson.module.course.id}/lessons/${lesson.id}`)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center gap-3 w-full rounded-md px-2 py-2 text-sm text-left transition-colors ${
                        selectedIndex === idx ? "bg-accent text-accent-foreground" : ""
                      }`}
                    >
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{lesson.title}</p>
                        <p className="text-xs text-muted-foreground">{lesson.module.course.title}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Colonies */}
            {results.colonies.length > 0 && (
              <div className="px-2 py-2">
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Colonies</p>
                {results.colonies.map((colony) => {
                  itemIndex++
                  const idx = itemIndex
                  return (
                    <button
                      key={colony.id}
                      onClick={() => navigate(`/colonies/${colony.id}`)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center gap-3 w-full rounded-md px-2 py-2 text-sm text-left transition-colors ${
                        selectedIndex === idx ? "bg-accent text-accent-foreground" : ""
                      }`}
                    >
                      <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{colony.name}</p>
                          <p className="text-xs text-muted-foreground">{colony.course.title}</p>
                        </div>
                        {colony.isPrivate && <Lock className="h-3 w-3 text-muted-foreground shrink-0" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowLeft,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  PlayCircle,
  FileText,
  Link as LinkIcon,
  BookOpen,
  ClipboardList,
  GripVertical,
  Pencil,
} from "lucide-react"
import { ResourceFormDialog, type BuilderResource, type ResourceType } from "./resource-form"
import { FileUpload } from "@/components/ui/file-upload"

// Types for the builder state
interface BuilderLesson {
  clientId: string
  title: string
  description: string
  resources: BuilderResource[]
}

interface BuilderModule {
  clientId: string
  title: string
  description: string
  lessons: BuilderLesson[]
}

interface BuilderState {
  title: string
  description: string
  department: string
  difficulty: string
  imageUrl: string
  modules: BuilderModule[]
}

// Initial course data for edit mode
export interface InitialCourseData {
  id: string
  title: string
  description: string
  department: string | null
  difficulty: string | null
  imageUrl: string | null
  modules: {
    id: string
    title: string
    description: string | null
    orderIndex: number
    lessons: {
      id: string
      title: string
      description: string | null
      orderIndex: number
      resources: {
        id: string
        title: string
        type: string
        url: string
        content: string | null
        duration: number | null
        orderIndex: number
      }[]
    }[]
  }[]
}

function generateId() {
  return Math.random().toString(36).substring(2, 10)
}

function getResourceIcon(type: string) {
  switch (type) {
    case "VIDEO": return <PlayCircle className="h-3.5 w-3.5" />
    case "PDF": return <FileText className="h-3.5 w-3.5" />
    case "LINK": return <LinkIcon className="h-3.5 w-3.5" />
    case "READING": return <BookOpen className="h-3.5 w-3.5" />
    case "ASSIGNMENT": return <ClipboardList className="h-3.5 w-3.5" />
    default: return <FileText className="h-3.5 w-3.5" />
  }
}

function moveItem<T>(arr: T[], fromIndex: number, direction: "up" | "down"): T[] {
  const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1
  if (toIndex < 0 || toIndex >= arr.length) return arr
  const newArr = [...arr]
  ;[newArr[fromIndex], newArr[toIndex]] = [newArr[toIndex], newArr[fromIndex]]
  return newArr
}

function convertInitialData(data: InitialCourseData): BuilderState {
  return {
    title: data.title,
    description: data.description,
    department: data.department ?? "",
    difficulty: data.difficulty ?? "",
    imageUrl: data.imageUrl ?? "",
    modules: data.modules
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((m) => ({
        clientId: m.id,
        title: m.title,
        description: m.description ?? "",
        lessons: m.lessons
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((l) => ({
            clientId: l.id,
            title: l.title,
            description: l.description ?? "",
            resources: l.resources
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map((r) => ({
                clientId: r.id,
                title: r.title,
                type: r.type as ResourceType,
                url: r.url,
                content: r.content ?? "",
                duration: r.duration,
              })),
          })),
      })),
  }
}

interface CourseBuilderProps {
  initialCourse?: InitialCourseData
}

export function CourseBuilder({ initialCourse }: CourseBuilderProps) {
  const router = useRouter()
  const isEditMode = !!initialCourse

  const [state, setState] = useState<BuilderState>(
    initialCourse
      ? convertInitialData(initialCourse)
      : {
          title: "",
          description: "",
          department: "",
          difficulty: "",
          imageUrl: "",
          modules: [],
        }
  )

  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    new Set(initialCourse?.modules.map((m) => m.id) ?? [])
  )
  const [expandedLessons, setExpandedLessons] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Resource dialog state
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false)
  const [resourceTarget, setResourceTarget] = useState<{ moduleIdx: number; lessonIdx: number } | null>(null)
  const [editingResource, setEditingResource] = useState<{ moduleIdx: number; lessonIdx: number; resourceIdx: number } | null>(null)

  // Toggle expand/collapse
  function toggleModule(clientId: string) {
    setExpandedModules((prev) => {
      const next = new Set(prev)
      if (next.has(clientId)) next.delete(clientId)
      else next.add(clientId)
      return next
    })
  }

  function toggleLesson(clientId: string) {
    setExpandedLessons((prev) => {
      const next = new Set(prev)
      if (next.has(clientId)) next.delete(clientId)
      else next.add(clientId)
      return next
    })
  }

  // Module operations
  function addModule() {
    const newModule: BuilderModule = {
      clientId: generateId(),
      title: "",
      description: "",
      lessons: [{ clientId: generateId(), title: "", description: "", resources: [] }],
    }
    setState((prev) => ({ ...prev, modules: [...prev.modules, newModule] }))
    setExpandedModules((prev) => new Set([...prev, newModule.clientId]))
  }

  function updateModule(idx: number, field: "title" | "description", value: string) {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    }))
  }

  function removeModule(idx: number) {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== idx),
    }))
  }

  function moveModule(idx: number, direction: "up" | "down") {
    setState((prev) => ({
      ...prev,
      modules: moveItem(prev.modules, idx, direction),
    }))
  }

  // Lesson operations
  function addLesson(moduleIdx: number) {
    const newLesson: BuilderLesson = {
      clientId: generateId(),
      title: "",
      description: "",
      resources: [],
    }
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) =>
        i === moduleIdx ? { ...m, lessons: [...m.lessons, newLesson] } : m
      ),
    }))
  }

  function updateLesson(moduleIdx: number, lessonIdx: number, field: "title" | "description", value: string) {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === moduleIdx
          ? {
              ...m,
              lessons: m.lessons.map((l, li) =>
                li === lessonIdx ? { ...l, [field]: value } : l
              ),
            }
          : m
      ),
    }))
  }

  function removeLesson(moduleIdx: number, lessonIdx: number) {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === moduleIdx
          ? { ...m, lessons: m.lessons.filter((_, li) => li !== lessonIdx) }
          : m
      ),
    }))
  }

  function moveLesson(moduleIdx: number, lessonIdx: number, direction: "up" | "down") {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === moduleIdx
          ? { ...m, lessons: moveItem(m.lessons, lessonIdx, direction) }
          : m
      ),
    }))
  }

  // Resource operations
  function openAddResource(moduleIdx: number, lessonIdx: number) {
    setResourceTarget({ moduleIdx, lessonIdx })
    setEditingResource(null)
    setResourceDialogOpen(true)
  }

  function openEditResource(moduleIdx: number, lessonIdx: number, resourceIdx: number) {
    setEditingResource({ moduleIdx, lessonIdx, resourceIdx })
    setResourceTarget({ moduleIdx, lessonIdx })
    setResourceDialogOpen(true)
  }

  function handleSaveResource(data: Omit<BuilderResource, "clientId">) {
    if (editingResource) {
      // Edit existing
      const { moduleIdx, lessonIdx, resourceIdx } = editingResource
      setState((prev) => ({
        ...prev,
        modules: prev.modules.map((m, mi) =>
          mi === moduleIdx
            ? {
                ...m,
                lessons: m.lessons.map((l, li) =>
                  li === lessonIdx
                    ? {
                        ...l,
                        resources: l.resources.map((r, ri) =>
                          ri === resourceIdx ? { ...r, ...data } : r
                        ),
                      }
                    : l
                ),
              }
            : m
        ),
      }))
    } else if (resourceTarget) {
      // Add new
      const { moduleIdx, lessonIdx } = resourceTarget
      const newResource: BuilderResource = {
        clientId: generateId(),
        ...data,
      }
      setState((prev) => ({
        ...prev,
        modules: prev.modules.map((m, mi) =>
          mi === moduleIdx
            ? {
                ...m,
                lessons: m.lessons.map((l, li) =>
                  li === lessonIdx
                    ? { ...l, resources: [...l.resources, newResource] }
                    : l
                ),
              }
            : m
        ),
      }))
    }
  }

  function removeResource(moduleIdx: number, lessonIdx: number, resourceIdx: number) {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === moduleIdx
          ? {
              ...m,
              lessons: m.lessons.map((l, li) =>
                li === lessonIdx
                  ? { ...l, resources: l.resources.filter((_, ri) => ri !== resourceIdx) }
                  : l
              ),
            }
          : m
      ),
    }))
  }

  // Validation
  function validate(): boolean {
    const newErrors: Record<string, string> = {}

    if (!state.title.trim()) newErrors.title = "Course title is required"
    if (!state.description.trim()) newErrors.description = "Description is required"
    if (state.modules.length === 0) newErrors.modules = "Add at least one chapter"

    state.modules.forEach((m, mi) => {
      if (!m.title.trim()) newErrors[`module_${mi}_title`] = "Chapter title is required"
      if (m.lessons.length === 0) newErrors[`module_${mi}_lessons`] = "Add at least one lesson"
      m.lessons.forEach((l, li) => {
        if (!l.title.trim()) newErrors[`lesson_${mi}_${li}_title`] = "Lesson title is required"
      })
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Submit
  async function handleSubmit(publish: boolean) {
    if (!validate()) return

    setSubmitting(true)
    try {
      const payload = {
        title: state.title.trim(),
        description: state.description.trim(),
        department: state.department.trim() || undefined,
        difficulty: state.difficulty || undefined,
        imageUrl: state.imageUrl || null,
        isPublished: publish,
        modules: state.modules.map((m, mi) => ({
          title: m.title.trim(),
          description: m.description.trim() || undefined,
          orderIndex: mi,
          lessons: m.lessons.map((l, li) => ({
            title: l.title.trim(),
            description: l.description.trim() || undefined,
            orderIndex: li,
            resources: l.resources.map((r, ri) => ({
              title: r.title,
              type: r.type,
              url: r.url,
              content: r.content || undefined,
              duration: r.duration || undefined,
              orderIndex: ri,
            })),
          })),
        })),
      }

      const url = isEditMode
        ? `/api/courses/custom/${initialCourse!.id}`
        : "/api/courses/custom"
      const method = isEditMode ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        setErrors({ submit: data.error || "Failed to save course" })
        return
      }

      const data = await res.json()
      const courseId = isEditMode ? initialCourse!.id : data.course.id
      router.push(`/courses/${courseId}`)
      router.refresh()
    } catch {
      setErrors({ submit: "Something went wrong. Please try again." })
    } finally {
      setSubmitting(false)
    }
  }

  const editingResourceData = editingResource
    ? state.modules[editingResource.moduleIdx]?.lessons[editingResource.lessonIdx]?.resources[editingResource.resourceIdx] ?? null
    : null

  return (
    <>
      {/* Header */}
      <Link
        href={isEditMode ? `/courses/${initialCourse!.id}` : "/courses"}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        {isEditMode ? "Back to Course" : "Back to Courses"}
      </Link>

      <h1 className="text-3xl font-bold mb-2">
        {isEditMode ? "Edit Course" : "Create a New Course"}
      </h1>
      <p className="text-muted-foreground mb-8">
        {isEditMode
          ? "Update your course structure and content."
          : "Build your own course with videos, PDFs, and more."}
      </p>

      {errors.submit && (
        <div className="bg-destructive/10 text-destructive rounded-lg p-4 mb-6">
          {errors.submit}
        </div>
      )}

      {/* Course Details */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Course Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={state.title}
              onChange={(e) => {
                setState((prev) => ({ ...prev, title: e.target.value }))
                setErrors((prev) => ({ ...prev, title: "" }))
              }}
              placeholder="e.g. Introduction to Web Development"
            />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={state.description}
              onChange={(e) => {
                setState((prev) => ({ ...prev, description: e.target.value }))
                setErrors((prev) => ({ ...prev, description: "" }))
              }}
              placeholder="Describe what students will learn..."
              rows={4}
            />
            {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="department">Department (optional)</Label>
              <Input
                id="department"
                value={state.department}
                onChange={(e) => setState((prev) => ({ ...prev, department: e.target.value }))}
                placeholder="e.g. Computer Science"
              />
            </div>
            <div className="space-y-2">
              <Label>Difficulty (optional)</Label>
              <Select
                value={state.difficulty}
                onValueChange={(v) => setState((prev) => ({ ...prev, difficulty: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Course Thumbnail (optional)</Label>
            {state.imageUrl ? (
              <div className="relative group w-fit">
                <img
                  src={state.imageUrl}
                  alt="Course thumbnail"
                  className="h-40 w-64 rounded-lg object-cover border"
                />
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, imageUrl: "" }))}
                  className="absolute top-2 right-2 bg-background/80 hover:bg-background rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </div>
            ) : (
              <FileUpload
                accept="image/jpeg,image/png,image/gif,image/webp"
                maxSizeMB={5}
                onUploadComplete={(url) => setState((prev) => ({ ...prev, imageUrl: url }))}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Course Structure */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Course Structure</h2>
          <Button onClick={addModule} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Add Chapter
          </Button>
        </div>

        {errors.modules && (
          <p className="text-sm text-destructive mb-4">{errors.modules}</p>
        )}

        <div className="space-y-4">
          {state.modules.map((module, mi) => {
            const isExpanded = expandedModules.has(module.clientId)
            return (
              <Card key={module.clientId}>
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col gap-1 pt-1">
                      <button
                        onClick={() => moveModule(mi, "up")}
                        disabled={mi === 0}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => moveModule(mi, "down")}
                        disabled={mi === state.modules.length - 1}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          onClick={() => toggleModule(module.clientId)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ChevronRight
                            className={`h-5 w-5 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                          />
                        </button>
                        <Badge variant="secondary" className="shrink-0">
                          Chapter {mi + 1}
                        </Badge>
                        <Input
                          value={module.title}
                          onChange={(e) => {
                            updateModule(mi, "title", e.target.value)
                            setErrors((prev) => ({ ...prev, [`module_${mi}_title`]: "" }))
                          }}
                          placeholder="Chapter title"
                          className="font-semibold"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeModule(mi)}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {errors[`module_${mi}_title`] && (
                        <p className="text-sm text-destructive ml-7">{errors[`module_${mi}_title`]}</p>
                      )}
                      {!isExpanded && (
                        <p className="text-sm text-muted-foreground ml-7">
                          {module.lessons.length} lesson{module.lessons.length !== 1 ? "s" : ""}
                          {module.lessons.reduce((acc, l) => acc + l.resources.length, 0) > 0 &&
                            ` · ${module.lessons.reduce((acc, l) => acc + l.resources.length, 0)} resources`}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-0">
                    <div className="ml-7 space-y-3">
                      {/* Module description */}
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Chapter description (optional)</Label>
                        <Input
                          value={module.description}
                          onChange={(e) => updateModule(mi, "description", e.target.value)}
                          placeholder="Brief description of this chapter..."
                          className="text-sm"
                        />
                      </div>

                      {errors[`module_${mi}_lessons`] && (
                        <p className="text-sm text-destructive">{errors[`module_${mi}_lessons`]}</p>
                      )}

                      {/* Lessons */}
                      {module.lessons.map((lesson, li) => {
                        const lessonExpanded = expandedLessons.has(lesson.clientId)
                        return (
                          <div
                            key={lesson.clientId}
                            className="border rounded-lg p-3 bg-muted/30"
                          >
                            <div className="flex items-start gap-2">
                              <div className="flex flex-col gap-0.5 pt-1">
                                <button
                                  onClick={() => moveLesson(mi, li, "up")}
                                  disabled={li === 0}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => moveLesson(mi, li, "down")}
                                  disabled={li === module.lessons.length - 1}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => toggleLesson(lesson.clientId)}
                                    className="text-muted-foreground hover:text-foreground"
                                  >
                                    <ChevronRight
                                      className={`h-4 w-4 transition-transform ${lessonExpanded ? "rotate-90" : ""}`}
                                    />
                                  </button>
                                  <span className="text-xs text-muted-foreground font-medium shrink-0">
                                    {mi + 1}.{li + 1}
                                  </span>
                                  <Input
                                    value={lesson.title}
                                    onChange={(e) => {
                                      updateLesson(mi, li, "title", e.target.value)
                                      setErrors((prev) => ({ ...prev, [`lesson_${mi}_${li}_title`]: "" }))
                                    }}
                                    placeholder="Lesson title"
                                    className="text-sm h-8"
                                  />
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeLesson(mi, li)}
                                    className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                                {errors[`lesson_${mi}_${li}_title`] && (
                                  <p className="text-sm text-destructive ml-6 mt-1">
                                    {errors[`lesson_${mi}_${li}_title`]}
                                  </p>
                                )}

                                {/* Collapsed: show resource badges */}
                                {!lessonExpanded && lesson.resources.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 mt-2 ml-6">
                                    {lesson.resources.map((r) => (
                                      <span
                                        key={r.clientId}
                                        className="inline-flex items-center gap-1 text-xs bg-background px-2 py-0.5 rounded-full border"
                                      >
                                        {getResourceIcon(r.type)}
                                        <span className="truncate max-w-[120px]">{r.title}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Expanded: show full lesson details */}
                                {lessonExpanded && (
                                  <div className="mt-3 ml-6 space-y-3">
                                    <Input
                                      value={lesson.description}
                                      onChange={(e) => updateLesson(mi, li, "description", e.target.value)}
                                      placeholder="Lesson description (optional)"
                                      className="text-sm h-8"
                                    />

                                    {/* Resources */}
                                    {lesson.resources.length > 0 && (
                                      <div className="space-y-1.5">
                                        {lesson.resources.map((resource, ri) => (
                                          <div
                                            key={resource.clientId}
                                            className="flex items-center gap-2 bg-background rounded-md px-3 py-2 border text-sm"
                                          >
                                            <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            {getResourceIcon(resource.type)}
                                            <span className="flex-1 truncate">{resource.title}</span>
                                            <Badge variant="outline" className="text-xs shrink-0">
                                              {resource.type}
                                            </Badge>
                                            <button
                                              onClick={() => openEditResource(mi, li, ri)}
                                              className="text-muted-foreground hover:text-foreground"
                                            >
                                              <Pencil className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                              onClick={() => removeResource(mi, li, ri)}
                                              className="text-muted-foreground hover:text-destructive"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openAddResource(mi, li)}
                                      className="text-xs"
                                    >
                                      <Plus className="h-3.5 w-3.5 mr-1" />
                                      Add Resource
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(mi)}
                        className="w-full border-dashed"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add Lesson
                      </Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}

          {state.modules.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed rounded-lg">
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No chapters yet</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Start building your course by adding a chapter.
              </p>
              <Button onClick={addModule}>
                <Plus className="h-4 w-4 mr-1" />
                Add First Chapter
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pb-8">
        <Button
          variant="outline"
          onClick={() => handleSubmit(false)}
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Save as Draft"}
        </Button>
        <Button onClick={() => handleSubmit(true)} disabled={submitting}>
          {submitting ? "Publishing..." : "Publish Course"}
        </Button>
      </div>

      {/* Resource Dialog */}
      <ResourceFormDialog
        open={resourceDialogOpen}
        onOpenChange={setResourceDialogOpen}
        onSave={handleSaveResource}
        initialData={editingResourceData}
      />
    </>
  )
}

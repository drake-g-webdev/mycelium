"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileUpload } from "@/components/ui/file-upload"

export type ResourceType = "VIDEO" | "PDF" | "READING" | "LINK" | "ASSIGNMENT"

export interface BuilderResource {
  clientId: string
  title: string
  type: ResourceType
  url: string
  content: string
  duration: number | null
}

interface ResourceFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (resource: Omit<BuilderResource, "clientId">) => void
  initialData?: BuilderResource | null
}

export function ResourceFormDialog({ open, onOpenChange, onSave, initialData }: ResourceFormProps) {
  const [type, setType] = useState<ResourceType>(initialData?.type ?? "VIDEO")
  const [title, setTitle] = useState(initialData?.title ?? "")
  const [url, setUrl] = useState(initialData?.url ?? "")
  const [content, setContent] = useState(initialData?.content ?? "")
  const [duration, setDuration] = useState(initialData?.duration?.toString() ?? "")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [urlMode, setUrlMode] = useState<"url" | "upload">("url")

  function resetForm() {
    setType(initialData?.type ?? "VIDEO")
    setTitle(initialData?.title ?? "")
    setUrl(initialData?.url ?? "")
    setContent(initialData?.content ?? "")
    setDuration(initialData?.duration?.toString() ?? "")
    setErrors({})
    setUrlMode("url")
  }

  function handleOpenChange(open: boolean) {
    if (!open) resetForm()
    onOpenChange(open)
  }

  function handleSave() {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) newErrors.title = "Title is required"
    if (!url.trim()) {
      if (type !== "READING" && type !== "ASSIGNMENT") newErrors.url = "URL is required"
    } else if (!url.startsWith("/uploads/")) {
      try {
        new URL(url)
      } catch {
        newErrors.url = "Must be a valid URL"
      }
    }

    if (type === "ASSIGNMENT" && !content.trim()) {
      newErrors.content = "Assignment instructions are required"
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSave({
      title: title.trim(),
      type,
      url: url.trim() || "",
      content: (type === "READING" || type === "ASSIGNMENT") ? content : "",
      duration: type === "VIDEO" && duration ? parseInt(duration, 10) : null,
    })

    resetForm()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Resource" : "Add Resource"}</DialogTitle>
          <DialogDescription>
            Add a YouTube video, PDF, reading, assignment, or external link.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as ResourceType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VIDEO">Video</SelectItem>
                <SelectItem value="PDF">PDF</SelectItem>
                <SelectItem value="READING">Reading / Text</SelectItem>
                <SelectItem value="LINK">External Link</SelectItem>
                <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErrors((prev) => ({ ...prev, title: "" })) }}
              placeholder="e.g. Introduction to Variables"
            />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>

          {(type === "VIDEO" || type === "LINK") && (
            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                value={url}
                onChange={(e) => { setUrl(e.target.value); setErrors((prev) => ({ ...prev, url: "" })) }}
                placeholder={
                  type === "VIDEO"
                    ? "https://youtube.com/watch?v=..."
                    : "https://example.com/resource"
                }
              />
              {errors.url && <p className="text-sm text-destructive">{errors.url}</p>}
            </div>
          )}

          {type === "PDF" && (
            <div className="space-y-2">
              <Label>PDF Source</Label>
              <div className="flex gap-2 mb-2">
                <Button type="button" variant={urlMode === "url" ? "secondary" : "ghost"} size="sm" onClick={() => setUrlMode("url")}>
                  Paste URL
                </Button>
                <Button type="button" variant={urlMode === "upload" ? "secondary" : "ghost"} size="sm" onClick={() => setUrlMode("upload")}>
                  Upload File
                </Button>
              </div>
              {urlMode === "url" ? (
                <>
                  <Input
                    value={url}
                    onChange={(e) => { setUrl(e.target.value); setErrors((prev) => ({ ...prev, url: "" })) }}
                    placeholder="https://example.com/document.pdf"
                  />
                  {errors.url && <p className="text-sm text-destructive">{errors.url}</p>}
                </>
              ) : (
                <FileUpload
                  accept="application/pdf"
                  onUploadComplete={(fileUrl) => { setUrl(fileUrl); setErrors((prev) => ({ ...prev, url: "" })) }}
                  currentUrl={url.startsWith("/uploads/") ? url : undefined}
                />
              )}
            </div>
          )}

          {type === "READING" && (
            <>
              <div className="space-y-2">
                <Label>URL (optional)</Label>
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/article (optional)"
                />
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste or write reading content here..."
                  rows={6}
                />
              </div>
            </>
          )}

          {type === "ASSIGNMENT" && (
            <>
              <div className="space-y-2">
                <Label>Instructions</Label>
                <Textarea
                  value={content}
                  onChange={(e) => { setContent(e.target.value); setErrors((prev) => ({ ...prev, content: "" })) }}
                  placeholder="Describe the assignment, what students should do, what to submit..."
                  rows={6}
                />
                {errors.content && <p className="text-sm text-destructive">{errors.content}</p>}
              </div>
              <div className="space-y-2">
                <Label>Reference Material (optional)</Label>
                <div className="flex gap-2 mb-2">
                  <Button type="button" variant={urlMode === "url" ? "secondary" : "ghost"} size="sm" onClick={() => setUrlMode("url")}>
                    Paste URL
                  </Button>
                  <Button type="button" variant={urlMode === "upload" ? "secondary" : "ghost"} size="sm" onClick={() => setUrlMode("upload")}>
                    Upload File
                  </Button>
                </div>
                {urlMode === "url" ? (
                  <>
                    <Input
                      value={url}
                      onChange={(e) => { setUrl(e.target.value); setErrors((prev) => ({ ...prev, url: "" })) }}
                      placeholder="https://example.com/reference-material"
                    />
                    <p className="text-xs text-muted-foreground">
                      Link to an example, rubric, or reference material for this assignment.
                    </p>
                    {errors.url && <p className="text-sm text-destructive">{errors.url}</p>}
                  </>
                ) : (
                  <FileUpload
                    accept="image/*,application/pdf,.doc,.docx,.ppt,.pptx,.txt,.md"
                    onUploadComplete={(fileUrl) => { setUrl(fileUrl); setErrors((prev) => ({ ...prev, url: "" })) }}
                    currentUrl={url.startsWith("/uploads/") ? url : undefined}
                  />
                )}
              </div>
            </>
          )}

          {type === "VIDEO" && (
            <div className="space-y-2">
              <Label>Duration (seconds, optional)</Label>
              <Input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 3600 for 1 hour"
                min="1"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            {initialData ? "Update" : "Add Resource"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

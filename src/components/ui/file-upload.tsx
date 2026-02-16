"use client"

import { useState, useRef, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Upload,
  X,
  FileText,
  Loader2,
  CheckCircle2,
} from "lucide-react"

interface FileUploadProps {
  onUploadComplete: (url: string) => void
  accept?: string
  maxSizeMB?: number
  className?: string
  currentUrl?: string
}

type UploadStatus = "idle" | "uploading" | "success" | "error"

export function FileUpload({
  onUploadComplete,
  accept = "image/*,application/pdf,.doc,.docx,.ppt,.pptx,.txt,.md",
  maxSizeMB = 10,
  className,
  currentUrl,
}: FileUploadProps) {
  const [status, setStatus] = useState<UploadStatus>(currentUrl ? "success" : "idle")
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(currentUrl ?? null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    setError(null)

    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File too large. Maximum size is ${maxSizeMB}MB.`)
      return
    }

    setFileName(file.name)
    setStatus("uploading")

    if (file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (e) => setPreview(e.target?.result as string)
      reader.readAsDataURL(file)
    } else {
      setPreview(null)
    }

    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Upload failed")
      }

      const data = await res.json()
      setUploadedUrl(data.url)
      setStatus("success")
      onUploadComplete(data.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setStatus("error")
    }
  }, [maxSizeMB, onUploadComplete])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  function handleRemove() {
    setStatus("idle")
    setPreview(null)
    setFileName(null)
    setUploadedUrl(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ""
    onUploadComplete("")
  }

  return (
    <div className={cn("space-y-2", className)}>
      {status === "idle" || status === "error" ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
            dragOver
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50"
          )}
        >
          <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            Drag and drop a file here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Max {maxSizeMB}MB
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleChange}
            className="hidden"
          />
        </div>
      ) : status === "uploading" ? (
        <div className="border rounded-lg p-4 flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{fileName}</p>
            <p className="text-xs text-muted-foreground">Uploading...</p>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg p-4 flex items-center gap-3">
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              className="h-10 w-10 rounded object-cover"
            />
          ) : (
            <FileText className="h-5 w-5 text-muted-foreground" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{fileName || uploadedUrl}</p>
            <div className="flex items-center gap-1 text-xs text-green-600">
              <CheckCircle2 className="h-3 w-3" />
              Uploaded
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); handleRemove() }}
            className="shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}

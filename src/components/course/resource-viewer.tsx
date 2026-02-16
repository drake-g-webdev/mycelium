"use client"

import { useState, useEffect } from "react"
import ReactMarkdown from "react-markdown"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  PlayCircle,
  FileText,
  Link as LinkIcon,
  ExternalLink,
  BookOpen,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ClipboardList,
  Loader2,
} from "lucide-react"
import { formatDuration } from "@/lib/ocw"
import { FileUpload } from "@/components/ui/file-upload"

interface Resource {
  id: string
  type: string
  title: string
  url: string
  content: string | null
  duration: number | null
  orderIndex: number
}

interface ResourceViewerProps {
  resources: Resource[]
  description?: string | null
  onComplete?: () => void
  isCompleted?: boolean
}

/**
 * Decode HTML entities and format content for display as markdown
 */
function formatDescription(text: string): string {
  // Decode HTML entities
  let formatted = text
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')

  // Add structure: identify sessions and parts at the START of lines only
  // Session headers (only when at start of content or after newline)
  formatted = formatted.replace(/(^|\n)Session (\d+)\s*/g, '\n\n---\n\n## Session $2\n\n')

  // Part headers (only for "Part X:" patterns that look like section headers)
  // Match "Part X:" only when preceded by newline and followed by a title word
  formatted = formatted.replace(/\nPart (\d+):\s+([A-Z])/g, '\n\n### Part $1: $2')

  // Section labels - make them bold
  formatted = formatted.replace(/\n(Speaker|Speakers|Topics|Readings|Reading|Panel)\s+/g, '\n\n**$1:** ')

  // Clean up multiple newlines and separators
  formatted = formatted.replace(/\n{3,}/g, '\n\n')
  formatted = formatted.replace(/---\s*\n\n---/g, '---')

  return formatted.trim()
}

/**
 * Component to render formatted description content with markdown
 */
function DescriptionContent({ description }: { description: string }) {
  const formatted = formatDescription(description)

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          <CardTitle className="text-lg">Course Materials</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <ReactMarkdown
            components={{
              h2: ({ children }) => (
                <h2 className="text-xl font-bold mt-6 mb-3 text-foreground border-b pb-2">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-lg font-semibold mt-4 mb-2 text-foreground">
                  {children}
                </h3>
              ),
              p: ({ children }) => (
                <p className="mb-3 text-muted-foreground leading-relaxed">
                  {children}
                </p>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold text-foreground">
                  {children}
                </strong>
              ),
              hr: () => <hr className="my-6 border-border" />,
            }}
          >
            {formatted}
          </ReactMarkdown>
        </div>
      </CardContent>
    </Card>
  )
}

function getResourceIcon(type: string) {
  switch (type) {
    case "VIDEO":
      return <PlayCircle className="h-5 w-5" />
    case "PDF":
      return <FileText className="h-5 w-5" />
    case "LINK":
      return <LinkIcon className="h-5 w-5" />
    case "READING":
      return <BookOpen className="h-5 w-5" />
    case "ASSIGNMENT":
      return <ClipboardList className="h-5 w-5" />
    default:
      return <FileText className="h-5 w-5" />
  }
}

function getYouTubeVideoId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/
  )
  return match?.[1] ?? null
}

function YouTubeThumbnailLink({ videoId, title }: { videoId: string; title: string }) {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`
  return (
    <a
      href={watchUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="aspect-video w-full rounded-lg overflow-hidden bg-black relative group block"
    >
      <img
        src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
        alt={title}
        className="w-full h-full object-cover"
        onError={(e) => {
          (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
        }}
      />
      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
        <div className="text-center">
          <PlayCircle className="h-16 w-16 text-white mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <span className="text-white text-sm font-medium">Watch on YouTube</span>
        </div>
      </div>
    </a>
  )
}

function VideoPlayer({ url, title }: { url: string; title: string }) {
  const videoId = getYouTubeVideoId(url)

  if (videoId) {
    return (
      <YouTubeThumbnailLink videoId={videoId} title={title} />
    )
  }

  // Handle Archive.org MP4 URLs
  if (url.includes("archive.org") && url.endsWith(".mp4")) {
    return (
      <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
        <video
          src={url}
          title={title}
          className="w-full h-full"
          controls
          playsInline
        >
          Your browser does not support the video tag.
        </video>
      </div>
    )
  }

  // Fallback for other video URLs
  return (
    <div className="aspect-video w-full rounded-lg overflow-hidden bg-muted flex items-center justify-center">
      <div className="text-center">
        <PlayCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-sm text-muted-foreground mb-4">External video content</p>
        <Button asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4 mr-2" />
            Open in new tab
          </a>
        </Button>
      </div>
    </div>
  )
}

function PDFViewer({ url, title }: { url: string; title: string }) {
  return (
    <div className="space-y-4">
      <div className="aspect-[3/4] w-full rounded-lg overflow-hidden border">
        <iframe
          src={url}
          title={title}
          className="w-full h-full"
        />
      </div>
      <div className="flex justify-center">
        <Button variant="outline" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4 mr-2" />
            Open PDF in new tab
          </a>
        </Button>
      </div>
    </div>
  )
}

function ReadingContent({ content, url }: { content: string | null; url: string }) {
  if (content) {
    return (
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </div>
    )
  }

  return (
    <div className="text-center py-12 border-2 border-dashed rounded-lg">
      <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <p className="text-sm text-muted-foreground mb-4">Reading content available externally</p>
      <Button asChild>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4 mr-2" />
          Open reading
        </a>
      </Button>
    </div>
  )
}

interface AssignmentSubmission {
  id: string
  content: string | null
  submissionUrl: string | null
  completedAt: string
}

function AssignmentViewer({ resource }: { resource: Resource }) {
  const [submission, setSubmission] = useState<AssignmentSubmission | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [responseText, setResponseText] = useState("")
  const [submissionUrl, setSubmissionUrl] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [uploadMode, setUploadMode] = useState<"url" | "upload">("url")

  useEffect(() => {
    async function fetchSubmission() {
      try {
        const res = await fetch(`/api/assignments/submit?resourceId=${resource.id}`)
        if (res.ok) {
          const data = await res.json()
          if (data) {
            setSubmission(data)
            setResponseText(data.content || "")
            setSubmissionUrl(data.submissionUrl || "")
            setSubmitted(true)
          }
        }
      } catch {
        // ignore - user may not be logged in
      } finally {
        setLoading(false)
      }
    }
    fetchSubmission()
  }, [resource.id])

  async function handleSubmit() {
    setSubmitting(true)
    try {
      const res = await fetch("/api/assignments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId: resource.id,
          content: responseText || null,
          submissionUrl: submissionUrl || null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setSubmission(data)
        setSubmitted(true)
      }
    } catch {
      // handle error silently
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Assignment Instructions */}
      <div>
        <h3 className="font-semibold mb-3">Instructions</h3>
        <div className="prose prose-sm dark:prose-invert max-w-none rounded-lg border p-4" style={{ backgroundColor: "hsl(var(--muted) / 0.3)" }}>
          <ReactMarkdown>{resource.content || "No instructions provided."}</ReactMarkdown>
        </div>
      </div>

      {/* Reference Material */}
      {resource.url && (
        <div>
          <h3 className="font-semibold mb-2">Reference Material</h3>
          <Button variant="outline" asChild>
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              View reference
            </a>
          </Button>
        </div>
      )}

      <Separator />

      {/* Submission Section */}
      <div>
        <h3 className="font-semibold mb-3">
          {submitted ? "Your Submission" : "Submit Your Work"}
        </h3>

        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground py-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Response (optional)</Label>
              <Textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write your response or notes about the assignment..."
                rows={4}
                disabled={submitting}
              />
            </div>

            <div className="space-y-2">
              <Label>Submission (optional)</Label>
              <div className="flex gap-2 mb-2">
                <Button
                  type="button"
                  variant={uploadMode === "url" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setUploadMode("url")}
                  disabled={submitting}
                >
                  Paste Link
                </Button>
                <Button
                  type="button"
                  variant={uploadMode === "upload" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setUploadMode("upload")}
                  disabled={submitting}
                >
                  Upload File
                </Button>
              </div>
              {uploadMode === "url" ? (
                <>
                  <Input
                    value={submissionUrl}
                    onChange={(e) => setSubmissionUrl(e.target.value)}
                    placeholder="https://drive.google.com/... or link to your work"
                    disabled={submitting}
                  />
                  <p className="text-xs text-muted-foreground">
                    Link to your uploaded work (Google Drive, Dropbox, GitHub, etc.)
                  </p>
                </>
              ) : (
                <FileUpload
                  onUploadComplete={(fileUrl) => setSubmissionUrl(fileUrl)}
                  currentUrl={submissionUrl?.startsWith("/uploads/") ? submissionUrl : undefined}
                />
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : submitted ? (
                  "Update Submission"
                ) : (
                  "Submit Assignment"
                )}
              </Button>

              {submitted && (
                <Badge variant="default" className="gap-1 bg-green-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Submitted
                </Badge>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ExternalLink_({ url, title }: { url: string; title: string }) {
  return (
    <div className="text-center py-12 border-2 border-dashed rounded-lg">
      <LinkIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4">This resource links to external content</p>
      <Button asChild>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4 mr-2" />
          Open link
        </a>
      </Button>
    </div>
  )
}

export function ResourceViewer({ resources, description, onComplete, isCompleted }: ResourceViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [showSlides, setShowSlides] = useState(true)

  // If no resources but we have a description, show it as the main content
  if (!resources.length) {
    if (description && description.length > 100) {
      return (
        <div className="space-y-6">
          <DescriptionContent description={description} />
          {onComplete && (
            <div className="flex justify-end">
              <Button
                onClick={onComplete}
                variant={isCompleted ? "secondary" : "default"}
                className={isCompleted ? "gap-2" : ""}
              >
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Completed
                  </>
                ) : (
                  "Mark as Complete"
                )}
              </Button>
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg">
        <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="font-semibold mb-2">No resources available</h3>
        <p className="text-sm text-muted-foreground">
          This lesson doesn&apos;t have any resources yet.
        </p>
      </div>
    )
  }

  // Check for video + PDF combination (video lecture with slides)
  const videoResource = resources.find(r => r.type === "VIDEO")
  const pdfResources = resources.filter(r => r.type === "PDF")
  const otherResources = resources.filter(r => r.type !== "VIDEO" && r.type !== "PDF")
  const isVideoWithSlides = videoResource && pdfResources.length > 0

  // For video + slides combo, render them together
  if (isVideoWithSlides) {
    return (
      <div className="space-y-6">
        {/* Video Section */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5" />
                <CardTitle className="text-lg">{videoResource.title}</CardTitle>
              </div>
              <Badge variant="outline">VIDEO</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <VideoPlayer url={videoResource.url} title={videoResource.title} />
          </CardContent>
        </Card>

        {/* Slides Section - Collapsible */}
        {pdfResources.map((pdf, index) => (
          <Card key={pdf.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  <CardTitle className="text-lg">
                    {pdf.title.replace(/^📄\s*/, '')}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">SLIDES</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSlides(!showSlides)}
                  >
                    {showSlides ? "Hide" : "Show"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            {showSlides && (
              <CardContent>
                <div className="space-y-4">
                  <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border bg-muted">
                    <iframe
                      src={pdf.url}
                      title={pdf.title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex justify-center">
                    <Button variant="outline" size="sm" asChild>
                      <a href={pdf.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Open in new tab
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>
        ))}

        {/* Other resources if any */}
        {otherResources.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Additional Resources</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {otherResources.map((resource) => (
                  <a
                    key={resource.id}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                  >
                    {getResourceIcon(resource.type)}
                    <span>{resource.title}</span>
                    <ExternalLink className="h-4 w-4 ml-auto" />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Complete button */}
        {onComplete && (
          <div className="flex justify-end">
            <Button
              onClick={onComplete}
              variant={isCompleted ? "secondary" : "default"}
              className={isCompleted ? "gap-2" : ""}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Completed
                </>
              ) : (
                "Mark as Complete"
              )}
            </Button>
          </div>
        )}
      </div>
    )
  }

  // For other resource combinations, use tab-based navigation
  const activeResource = resources[activeIndex]

  const renderContent = () => {
    switch (activeResource.type) {
      case "VIDEO":
        return <VideoPlayer url={activeResource.url} title={activeResource.title} />
      case "PDF":
        return <PDFViewer url={activeResource.url} title={activeResource.title} />
      case "READING":
      case "TEXT":
        return <ReadingContent content={activeResource.content} url={activeResource.url} />
      case "ASSIGNMENT":
        return <AssignmentViewer resource={activeResource} />
      default:
        return <ExternalLink_ url={activeResource.url} title={activeResource.title} />
    }
  }

  return (
    <div className="space-y-6">
      {/* Resource selector tabs */}
      {resources.length > 1 && (
        <Tabs
          value={activeIndex.toString()}
          onValueChange={(v) => setActiveIndex(parseInt(v))}
        >
          <TabsList className="w-full justify-start overflow-x-auto">
            {resources.map((resource, index) => (
              <TabsTrigger
                key={resource.id}
                value={index.toString()}
                className="gap-2"
              >
                {getResourceIcon(resource.type)}
                <span className="hidden sm:inline">{resource.title}</span>
                <span className="sm:hidden">{index + 1}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {/* Active resource info */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {getResourceIcon(activeResource.type)}
              <CardTitle className="text-lg">{activeResource.title}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{activeResource.type}</Badge>
              {activeResource.duration && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {formatDuration(activeResource.duration)}
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {renderContent()}
        </CardContent>
      </Card>

      {/* Navigation and complete buttons */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={activeIndex === 0}
            onClick={() => setActiveIndex((i) => i - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={activeIndex === resources.length - 1}
            onClick={() => setActiveIndex((i) => i + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        {onComplete && (
          <Button
            onClick={onComplete}
            variant={isCompleted ? "secondary" : "default"}
            className={isCompleted ? "gap-2" : ""}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Completed
              </>
            ) : (
              "Mark as Complete"
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

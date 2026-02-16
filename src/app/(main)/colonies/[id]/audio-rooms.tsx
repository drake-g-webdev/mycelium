"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import {
  Mic,
  Plus,
  Radio,
  Calendar,
  Clock,
  Loader2,
  Trash2,
  Play,
  Square,
  BookOpen,
  MessageCircle,
  HelpCircle,
  Star,
} from "lucide-react"

type RoomType = "STUDY" | "DISCUSSION" | "OFFICE_HOURS" | "GUEST"

interface AudioRoom {
  id: string
  title: string
  type: RoomType
  description: string | null
  isLive: boolean
  scheduledFor: string | null
  endedAt: string | null
  recordingUrl: string | null
  createdAt: string
  creatorId: string
  creator: {
    id: string
    name: string | null
    avatarUrl: string | null
  }
}

interface AudioRoomsSectionProps {
  colonyId: string
  userId: string
  isMember: boolean
}

const ROOM_TYPE_CONFIG: Record<RoomType, { label: string; icon: typeof Mic; color: string }> = {
  STUDY: { label: "Study Session", icon: BookOpen, color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
  DISCUSSION: { label: "Discussion", icon: MessageCircle, color: "text-green-600 bg-green-100 dark:bg-green-900/30" },
  OFFICE_HOURS: { label: "Office Hours", icon: HelpCircle, color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30" },
  GUEST: { label: "Guest Speaker", icon: Star, color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
}

export function AudioRoomsSection({ colonyId, userId, isMember }: AudioRoomsSectionProps) {
  const [rooms, setRooms] = useState<AudioRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch(`/api/colonies/${colonyId}/rooms`)
      if (res.ok) {
        const data = await res.json()
        setRooms(data)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [colonyId])

  useEffect(() => {
    fetchRooms()
  }, [fetchRooms])

  async function handleRoomAction(roomId: string, action: "go_live" | "end") {
    setActionLoading(roomId)
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      if (res.ok) {
        fetchRooms()
      }
    } catch {
      // silently fail
    } finally {
      setActionLoading(null)
    }
  }

  async function handleDelete(roomId: string) {
    if (!confirm("Delete this room?")) return
    setActionLoading(roomId)
    try {
      const res = await fetch(`/api/rooms/${roomId}`, { method: "DELETE" })
      if (res.ok) {
        setRooms((prev) => prev.filter((r) => r.id !== roomId))
      }
    } catch {
      // silently fail
    } finally {
      setActionLoading(null)
    }
  }

  function handleCreated(room: AudioRoom) {
    setRooms((prev) => [room, ...prev])
    setCreateOpen(false)
  }

  const liveRooms = rooms.filter((r) => r.isLive)
  const scheduledRooms = rooms.filter((r) => !r.isLive && !r.endedAt && r.scheduledFor)
  const endedRooms = rooms.filter((r) => !!r.endedAt)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {isMember && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Room
          </Button>
        </div>
      )}

      {/* Live Rooms */}
      {liveRooms.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Radio className="h-4 w-4 text-red-500 animate-pulse" />
            Live Now
          </h4>
          {liveRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              userId={userId}
              actionLoading={actionLoading === room.id}
              onAction={handleRoomAction}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Scheduled Rooms */}
      {scheduledRooms.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            Scheduled
          </h4>
          {scheduledRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              userId={userId}
              actionLoading={actionLoading === room.id}
              onAction={handleRoomAction}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Ended Rooms */}
      {endedRooms.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Past Rooms
          </h4>
          {endedRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              userId={userId}
              actionLoading={actionLoading === room.id}
              onAction={handleRoomAction}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {rooms.length === 0 && (
        <div className="text-center py-8">
          <Mic className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            No audio rooms yet. {isMember ? "Create one to get started!" : ""}
          </p>
        </div>
      )}

      <CreateRoomDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        colonyId={colonyId}
        onCreated={handleCreated}
      />
    </div>
  )
}

// ─── Room Card ───────────────────────────────────────────

interface RoomCardProps {
  room: AudioRoom
  userId: string
  actionLoading: boolean
  onAction: (roomId: string, action: "go_live" | "end") => void
  onDelete: (roomId: string) => void
}

function RoomCard({ room, userId, actionLoading, onAction, onDelete }: RoomCardProps) {
  const config = ROOM_TYPE_CONFIG[room.type]
  const Icon = config.icon
  const isCreator = room.creatorId === userId
  const isEnded = !!room.endedAt

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${config.color}`}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-medium truncate">{room.title}</h4>
              {room.isLive && (
                <Badge variant="destructive" className="text-xs gap-1">
                  <Radio className="h-3 w-3" />
                  LIVE
                </Badge>
              )}
              {isEnded && (
                <Badge variant="secondary" className="text-xs">Ended</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {config.label} &middot; {room.creator.name || "Unknown"}
            </p>
          </div>
        </div>
      </div>

      {room.description && (
        <p className="text-sm text-muted-foreground">{room.description}</p>
      )}

      {room.scheduledFor && !room.isLive && !isEnded && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {new Date(room.scheduledFor).toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
      )}

      {isEnded && room.endedAt && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Ended {new Date(room.endedAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
      )}

      {room.recordingUrl && (
        <a
          href={room.recordingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary hover:underline inline-flex items-center gap-1"
        >
          <Play className="h-3 w-3" />
          View Recording
        </a>
      )}

      {/* Actions — only for room creator */}
      {isCreator && !isEnded && (
        <div className="flex items-center gap-2 pt-1">
          {room.isLive ? (
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:text-destructive"
              disabled={actionLoading}
              onClick={() => onAction(room.id, "end")}
            >
              {actionLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
              ) : (
                <Square className="h-3.5 w-3.5 mr-1" />
              )}
              End Room
            </Button>
          ) : room.scheduledFor ? (
            <Button
              size="sm"
              variant="default"
              disabled={actionLoading}
              onClick={() => onAction(room.id, "go_live")}
            >
              {actionLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
              ) : (
                <Play className="h-3.5 w-3.5 mr-1" />
              )}
              Go Live
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive"
            disabled={actionLoading}
            onClick={() => onDelete(room.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Delete for ended rooms */}
      {isCreator && isEnded && (
        <div className="pt-1">
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive"
            disabled={actionLoading}
            onClick={() => onDelete(room.id)}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Delete
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Create Room Dialog ──────────────────────────────────

interface CreateRoomDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  colonyId: string
  onCreated: (room: AudioRoom) => void
}

function CreateRoomDialog({ open, onOpenChange, colonyId, onCreated }: CreateRoomDialogProps) {
  const [title, setTitle] = useState("")
  const [type, setType] = useState<RoomType>("STUDY")
  const [description, setDescription] = useState("")
  const [scheduled, setScheduled] = useState(false)
  const [scheduledFor, setScheduledFor] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  function reset() {
    setTitle("")
    setType("STUDY")
    setDescription("")
    setScheduled(false)
    setScheduledFor("")
    setError("")
  }

  function handleOpenChange(open: boolean) {
    if (!open) reset()
    onOpenChange(open)
  }

  async function handleCreate() {
    if (!title.trim()) {
      setError("Title is required")
      return
    }

    if (scheduled && !scheduledFor) {
      setError("Please select a date and time")
      return
    }

    setSaving(true)
    setError("")

    try {
      const res = await fetch(`/api/colonies/${colonyId}/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          type,
          description: description.trim() || undefined,
          scheduledFor: scheduled ? new Date(scheduledFor).toISOString() : undefined,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create room")
      }

      const room = await res.json()
      onCreated(room)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Audio Room</DialogTitle>
          <DialogDescription>
            Start a voice conversation with your Colony members.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Room Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as RoomType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="STUDY">Study Session</SelectItem>
                <SelectItem value="DISCUSSION">Discussion</SelectItem>
                <SelectItem value="OFFICE_HOURS">Office Hours</SelectItem>
                <SelectItem value="GUEST">Guest Speaker</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError("") }}
              placeholder="e.g. Chapter 5 Study Group"
            />
          </div>

          <div className="space-y-2">
            <Label>Description (optional)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will you be discussing?"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="schedule"
                checked={scheduled}
                onChange={(e) => setScheduled(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="schedule" className="cursor-pointer">Schedule for later</Label>
            </div>
            {scheduled && (
              <Input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => { setScheduledFor(e.target.value); setError("") }}
              />
            )}
            {!scheduled && (
              <p className="text-xs text-muted-foreground">
                Room will go live immediately when created.
              </p>
            )}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : scheduled ? (
              <>
                <Calendar className="h-4 w-4 mr-2" />
                Schedule Room
              </>
            ) : (
              <>
                <Radio className="h-4 w-4 mr-2" />
                Go Live
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

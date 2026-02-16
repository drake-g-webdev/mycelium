"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  StickyNote,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Check,
  X,
} from "lucide-react"

interface Note {
  id: string
  content: string
  timestamp: number | null
  createdAt: string
  updatedAt: string
}

interface LessonNotesProps {
  lessonId: string
  isLoggedIn: boolean
}

export function LessonNotes({ lessonId, isLoggedIn }: LessonNotesProps) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [newNote, setNewNote] = useState("")
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState("")

  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/notes?lessonId=${lessonId}`)
      if (res.ok) {
        const data = await res.json()
        setNotes(data)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [lessonId])

  useEffect(() => {
    if (isLoggedIn) fetchNotes()
    else setLoading(false)
  }, [fetchNotes, isLoggedIn])

  async function handleCreate() {
    if (!newNote.trim()) return
    setSaving(true)
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, content: newNote.trim() }),
      })
      if (res.ok) {
        const note = await res.json()
        setNotes((prev) => [note, ...prev])
        setNewNote("")
        setShowForm(false)
      }
    } catch {
      // silently fail
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(id: string) {
    if (!editContent.trim()) return
    setSaving(true)
    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent.trim() }),
      })
      if (res.ok) {
        const updated = await res.json()
        setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
        setEditingId(null)
      }
    } catch {
      // silently fail
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this note?")) return
    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" })
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n.id !== id))
      }
    } catch {
      // silently fail
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="text-center py-6">
        <StickyNote className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Log in to take notes on this lesson.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Add Note */}
      {showForm ? (
        <div className="space-y-2">
          <Textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Write your note..."
            rows={3}
            autoFocus
          />
          <div className="flex gap-2 justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => { setShowForm(false); setNewNote("") }}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleCreate} disabled={saving || !newNote.trim()}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
              Save
            </Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="outline" className="w-full" onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      )}

      {/* Notes List */}
      {notes.length === 0 && !showForm && (
        <div className="text-center py-4">
          <StickyNote className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No notes yet.</p>
        </div>
      )}

      {notes.map((note) => (
        <div key={note.id} className="rounded-lg border p-3 space-y-2">
          {editingId === note.id ? (
            <div className="space-y-2">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={3}
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                  <X className="h-3.5 w-3.5 mr-1" />
                  Cancel
                </Button>
                <Button size="sm" onClick={() => handleUpdate(note.id)} disabled={saving || !editContent.trim()}>
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm whitespace-pre-wrap">{note.content}</p>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {new Date(note.updatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => { setEditingId(note.id); setEditContent(note.content) }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(note.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

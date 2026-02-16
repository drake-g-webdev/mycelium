"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Copy, LogOut, Check, Settings } from "lucide-react"

interface ColonyDetailActionsProps {
  colonyId: string
  colonyName: string
  colonyDescription: string | null
  colonyIsPrivate: boolean
  inviteCode: string
  isAdmin: boolean
  isMember: boolean
}

export function ColonyDetailActions({
  colonyId,
  colonyName,
  colonyDescription,
  colonyIsPrivate,
  inviteCode,
  isAdmin,
  isMember,
}: ColonyDetailActionsProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  // Settings dialog state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [settingsName, setSettingsName] = useState(colonyName)
  const [settingsDescription, setSettingsDescription] = useState(colonyDescription || "")
  const [settingsIsPrivate, setSettingsIsPrivate] = useState(colonyIsPrivate)
  const [isSaving, setIsSaving] = useState(false)
  const [settingsError, setSettingsError] = useState("")

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleLeaveColony = async () => {
    if (!confirm("Are you sure you want to leave this Colony?")) return

    setIsLeaving(true)
    try {
      const response = await fetch(`/api/colonies/${colonyId}/members`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const data = await response.json()
        alert(data.error || "Failed to leave colony")
        return
      }

      router.push("/colonies")
      router.refresh()
    } catch (error) {
      alert("Something went wrong")
    } finally {
      setIsLeaving(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSettingsError("")

    try {
      const response = await fetch(`/api/colonies/${colonyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: settingsName,
          description: settingsDescription || null,
          isPrivate: settingsIsPrivate,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to update settings")
      }

      setIsSettingsOpen(false)
      router.refresh()
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyCode}
        className="gap-2"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy Code
          </>
        )}
      </Button>

      {isAdmin && (
        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleSaveSettings}>
              <DialogHeader>
                <DialogTitle>Colony Settings</DialogTitle>
                <DialogDescription>
                  Update your colony details and privacy settings.
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                {settingsError && (
                  <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 rounded-md">
                    {settingsError}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="settingsName">Colony Name</Label>
                  <Input
                    id="settingsName"
                    value={settingsName}
                    onChange={(e) => setSettingsName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settingsDescription">Description</Label>
                  <Input
                    id="settingsDescription"
                    value={settingsDescription}
                    onChange={(e) => setSettingsDescription(e.target.value)}
                    placeholder="What's this Colony about?"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="settingsIsPrivate"
                    checked={settingsIsPrivate}
                    onChange={(e) => setSettingsIsPrivate(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="settingsIsPrivate" className="text-sm font-normal">
                    Private Colony (invite code required to join)
                  </Label>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsSettingsOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving || !settingsName.trim()}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {isMember && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLeaveColony}
          disabled={isLeaving}
          className="text-destructive hover:text-destructive"
        >
          <LogOut className="h-4 w-4 mr-2" />
          {isLeaving ? "Leaving..." : "Leave"}
        </Button>
      )}
    </div>
  )
}

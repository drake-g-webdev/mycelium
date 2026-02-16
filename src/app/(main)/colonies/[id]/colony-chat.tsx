"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar } from "@/components/ui/avatar"
import { Send, Loader2 } from "lucide-react"

interface Message {
  id: string
  content: string
  createdAt: string
  user: {
    id: string
    name: string | null
    avatarUrl: string | null
  }
}

interface ColonyChatProps {
  colonyId: string
  userId: string
  isMember: boolean
}

export function ColonyChat({ colonyId, userId, isMember }: ColonyChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatContainerRef = useRef<HTMLDivElement>(null)
  const lastMessageIdRef = useRef<string | null>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/colonies/${colonyId}/messages`)
      if (res.ok) {
        const data = await res.json()
        // Messages come newest-first from API, reverse for display
        const sorted = [...data.messages].reverse()
        setMessages(sorted)

        // Auto-scroll if there's a new message
        const newestId = data.messages[0]?.id
        if (newestId && newestId !== lastMessageIdRef.current) {
          lastMessageIdRef.current = newestId
          setTimeout(scrollToBottom, 50)
        }
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [colonyId, scrollToBottom])

  useEffect(() => {
    fetchMessages()
    // Poll every 5 seconds for new messages
    const interval = setInterval(fetchMessages, 5000)
    return () => clearInterval(interval)
  }, [fetchMessages])

  async function handleSend() {
    if (!input.trim() || sending) return
    const content = input.trim()
    setInput("")
    setSending(true)

    try {
      const res = await fetch(`/api/colonies/${colonyId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      })

      if (res.ok) {
        const message = await res.json()
        setMessages((prev) => [...prev, message])
        lastMessageIdRef.current = message.id
        setTimeout(scrollToBottom, 50)
      }
    } catch {
      // Restore input if send fails
      setInput(content)
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[400px]">
      {/* Messages */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto space-y-1 pr-2 mb-3"
      >
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isOwn = msg.user.id === userId
            const showAvatar =
              i === 0 || messages[i - 1].user.id !== msg.user.id
            const showTimestamp =
              i === messages.length - 1 ||
              messages[i + 1].user.id !== msg.user.id ||
              new Date(messages[i + 1].createdAt).getTime() -
                new Date(msg.createdAt).getTime() >
                300000 // 5 min gap

            return (
              <div key={msg.id}>
                {showAvatar && (
                  <div
                    className={`flex items-center gap-2 mt-3 mb-1 ${
                      isOwn ? "justify-end" : ""
                    }`}
                  >
                    {!isOwn && (
                      <Avatar className="h-6 w-6">
                        <div className="h-full w-full bg-primary/20 flex items-center justify-center text-[10px] font-medium">
                          {msg.user.name?.charAt(0) || "?"}
                        </div>
                      </Avatar>
                    )}
                    <span className="text-xs font-medium">
                      {isOwn ? "You" : msg.user.name || "Unknown"}
                    </span>
                  </div>
                )}
                <div
                  className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-1.5 text-sm ${
                      isOwn
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
                {showTimestamp && (
                  <p
                    className={`text-[10px] text-muted-foreground mt-0.5 ${
                      isOwn ? "text-right" : ""
                    }`}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {isMember ? (
        <div className="flex gap-2 border-t pt-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            disabled={sending}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!input.trim() || sending}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      ) : (
        <div className="border-t pt-3 text-center">
          <p className="text-sm text-muted-foreground">
            Join this Colony to send messages.
          </p>
        </div>
      )}
    </div>
  )
}

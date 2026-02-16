"use client"

import ReactMarkdown from "react-markdown"

interface CourseDescriptionProps {
  description: string
}

export function CourseDescription({ description }: CourseDescriptionProps) {
  // Clean up the description - remove image tags and navigation elements
  const cleanDescription = description
    .replace(/\[!\[.*?\]\(.*?\)\]\(.*?\)/g, '') // Remove image links
    .replace(/!\[.*?\]\(.*?\)/g, '') // Remove images
    .replace(/#{3,}\s*/g, '\n\n') // Convert h3+ to line breaks
    .replace(/\*\s*\*\s*\*/g, '\n') // Remove horizontal rules made of asterisks
    .trim()

  return (
    <div className="text-muted-foreground prose prose-sm dark:prose-invert max-w-none">
      <ReactMarkdown
        components={{
          // Style links
          a: ({ children, href }) => (
            <a href={href} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          // Style bold text
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          // Style italic text
          em: ({ children }) => (
            <em className="italic">{children}</em>
          ),
          // Style lists
          ul: ({ children }) => (
            <ul className="list-disc list-inside mt-2 space-y-1">{children}</ul>
          ),
          li: ({ children }) => (
            <li className="text-muted-foreground">{children}</li>
          ),
          // Style paragraphs
          p: ({ children }) => (
            <p className="mb-2">{children}</p>
          ),
        }}
      >
        {cleanDescription}
      </ReactMarkdown>
    </div>
  )
}

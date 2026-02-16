"use client"

import { cn } from "@/lib/utils"

interface HexagonLogoProps {
  className?: string
  size?: "sm" | "md" | "lg"
}

export function HexagonLogo({ className, size = "md" }: HexagonLogoProps) {
  const sizeClasses = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-12 h-12",
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={cn(sizeClasses[size], className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer hexagon - yellow */}
      <path
        d="M50 5L93.3 27.5V72.5L50 95L6.7 72.5V27.5L50 5Z"
        fill="currentColor"
        className="text-primary"
      />
      {/* Inner hexagon - black/dark */}
      <path
        d="M50 20L78.3 36.25V68.75L50 85L21.7 68.75V36.25L50 20Z"
        fill="currentColor"
        className="text-primary-foreground"
      />
      {/* Center hexagon - yellow */}
      <path
        d="M50 35L64.4 43.5V60.5L50 69L35.6 60.5V43.5L50 35Z"
        fill="currentColor"
        className="text-primary"
      />
    </svg>
  )
}

"use client"

import { cn } from "@/lib/utils"

interface MyceliumLogoProps {
  className?: string
  size?: "sm" | "md" | "lg"
}

export function MyceliumLogo({ className, size = "md" }: MyceliumLogoProps) {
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
      {/* Central node */}
      <circle cx="50" cy="50" r="8" fill="currentColor" className="text-primary" />

      {/* Outer nodes */}
      <circle cx="20" cy="22" r="5" fill="currentColor" className="text-primary" />
      <circle cx="80" cy="18" r="4" fill="currentColor" className="text-primary" />
      <circle cx="85" cy="55" r="5" fill="currentColor" className="text-primary" />
      <circle cx="72" cy="85" r="4.5" fill="currentColor" className="text-primary" />
      <circle cx="25" cy="80" r="5" fill="currentColor" className="text-primary" />
      <circle cx="12" cy="52" r="4" fill="currentColor" className="text-primary" />

      {/* Secondary nodes */}
      <circle cx="38" cy="30" r="3" fill="currentColor" className="text-primary/70" />
      <circle cx="65" cy="35" r="3" fill="currentColor" className="text-primary/70" />
      <circle cx="70" cy="62" r="3" fill="currentColor" className="text-primary/70" />
      <circle cx="55" cy="75" r="3" fill="currentColor" className="text-primary/70" />
      <circle cx="32" cy="65" r="3" fill="currentColor" className="text-primary/70" />

      {/* Network branches - organic curved paths from center */}
      <g stroke="currentColor" className="text-primary" strokeWidth="2" strokeLinecap="round" opacity="0.6">
        {/* Center to top-left */}
        <path d="M50 50 Q42 38 38 30" />
        <path d="M38 30 Q28 24 20 22" />

        {/* Center to top-right */}
        <path d="M50 50 Q58 40 65 35" />
        <path d="M65 35 Q74 25 80 18" />

        {/* Center to right */}
        <path d="M50 50 Q68 52 85 55" />
        <path d="M70 62 Q78 58 85 55" />

        {/* Center to bottom-right */}
        <path d="M50 50 Q62 58 70 62" />
        <path d="M70 62 Q72 74 72 85" />

        {/* Center to bottom-left */}
        <path d="M50 50 Q48 64 55 75" />
        <path d="M55 75 Q38 82 25 80" />
        <path d="M32 65 Q28 74 25 80" />

        {/* Center to left */}
        <path d="M50 50 Q40 58 32 65" />
        <path d="M32 65 Q20 60 12 52" />

        {/* Cross-connections for organic feel */}
        <path d="M38 30 Q50 30 65 35" opacity="0.3" />
        <path d="M32 65 Q44 72 55 75" opacity="0.3" />
        <path d="M12 52 Q16 38 20 22" opacity="0.3" />
      </g>
    </svg>
  )
}

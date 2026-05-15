
"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'purple' | 'cyan' | 'pink' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
}

export function NeonButton({ 
  className, 
  variant = 'purple', 
  size = 'md', 
  children, 
  ...props 
}: NeonButtonProps) {
  const baseStyles = "relative inline-flex items-center justify-center rounded-lg font-medium transition-all duration-300 focus:outline-none overflow-hidden group active:scale-95"
  
  const variants = {
    purple: "bg-primary text-white neon-glow-purple hover:bg-primary/80",
    cyan: "bg-[#00f2ff] text-black neon-glow-cyan hover:bg-[#00f2ff]/80",
    pink: "bg-[#ff0099] text-white hover:bg-[#ff0099]/80",
    ghost: "bg-transparent text-white border border-white/20 hover:bg-white/10"
  }

  const sizes = {
    sm: "px-4 py-1.5 text-xs",
    md: "px-6 py-2.5 text-sm",
    lg: "px-8 py-3 text-base"
  }

  return (
    <button 
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      <span className="relative z-10 flex items-center gap-2">
        {children}
      </span>
      <div className="absolute inset-0 w-1/4 h-full bg-white/20 -skew-x-[45deg] -translate-x-[150%] group-hover:translate-x-[400%] transition-transform duration-700 pointer-events-none" />
    </button>
  )
}

import React from "react"

import { cn } from "@/lib/utils"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "secondary" | "outline" | "ghost"
  size?: "default" | "sm" | "lg"
}

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  const variantClass =
    variant === "secondary"
      ? "bg-slate-200 text-slate-900"
      : variant === "outline"
        ? "border border-slate-300 text-slate-900"
        : variant === "ghost"
          ? "bg-transparent text-slate-900"
          : "bg-slate-900 text-white"

  const sizeClass =
    size === "sm" ? "px-3 py-1.5 text-sm" : size === "lg" ? "px-5 py-3" : "px-4 py-2"

  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium transition-colors",
        variantClass,
        sizeClass,
        className,
      )}
      {...props}
    />
  )
}

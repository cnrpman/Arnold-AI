import React from "react"

import { cn } from "@/lib/utils"

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "secondary" | "outline"
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variantClass =
    variant === "secondary"
      ? "bg-slate-200 text-slate-900"
      : variant === "outline"
        ? "border border-slate-300 text-slate-900"
        : "bg-slate-900 text-white"

  return <span className={cn(variantClass, className)} {...props} />
}

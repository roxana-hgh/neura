import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-xl border border-input bg-card px-3 py-2.5 text-base leading-relaxed text-foreground shadow-xs outline-none md:text-sm dark:bg-input/20",
        "transition-[color,background-color,border-color,box-shadow] duration-150",
        "placeholder:text-muted-foreground/70",
        "hover:border-foreground/20",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:focus-visible:bg-input/30",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }

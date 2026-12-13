import * as React from "react"
import { CheckIcon } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"
import { useSlowFlag } from "@/hooks/useSlowFlag"

// Customised:
// - ticking it by hand sets `data-celebrate`, which plays the pop + tick draw in index.css
//   (not on load, so lists of finished tasks don't all animate at once);
// - `loading` draws a spinning ring around it, but only once the save has taken a moment (useSlowFlag).
function Checkbox({
  className,
  onCheckedChange,
  loading = false,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & { loading?: boolean }) {
  const [celebrate, setCelebrate] = React.useState(false)
  const slow = useSlowFlag(loading)

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-celebrate={celebrate || undefined}
      aria-busy={loading || undefined}
      onCheckedChange={(checked) => {
        setCelebrate(checked === true)
        onCheckedChange?.(checked)
      }}
      className={cn(
        "peer relative cursor-pointer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-3 sm:size-4 shrink-0 rounded-[4px] border shadow-xs transition-[background-color,border-color,box-shadow] duration-150 outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        <CheckIcon className="size-3 sm:size-3.5" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
      {slow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[5px] animate-spin rounded-full border-2 border-primary/20 border-t-primary motion-reduce:animate-none"
        />
      )}
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }

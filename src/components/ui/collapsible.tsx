import React from "react"

type CollapsibleContextValue = {
  open: boolean
  setOpen: (value: boolean) => void
}

const CollapsibleContext = React.createContext<CollapsibleContextValue | undefined>(undefined)

function useCollapsibleContext() {
  const context = React.useContext(CollapsibleContext)

  if (!context) {
    throw new Error("Collapsible components must be used within <Collapsible>")
  }

  return context
}

export function Collapsible({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const open = controlledOpen ?? uncontrolledOpen

  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setUncontrolledOpen(nextOpen)
    }

    onOpenChange?.(nextOpen)
  }

  return (
    <CollapsibleContext.Provider value={{ open, setOpen }}>
      <div {...props}>{children}</div>
    </CollapsibleContext.Provider>
  )
}

export function CollapsibleTrigger({
  className,
  onClick,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { open, setOpen } = useCollapsibleContext()

  return (
    <button
      type="button"
      aria-expanded={open}
      className={className}
      onClick={(event) => {
        setOpen(!open)
        onClick?.(event)
      }}
      {...props}
    />
  )
}

export function CollapsibleContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const { open } = useCollapsibleContext()

  if (!open) {
    return null
  }

  return (
    <div className={className} {...props}>
      {children}
    </div>
  )
}

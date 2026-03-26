import React from "react"

type AlertProps = React.HTMLAttributes<HTMLDivElement>

export function Alert({ className, ...props }: AlertProps) {
  return <div role="alert" className={className} {...props} />
}

export function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 className={className} {...props} />
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={className} {...props} />
}

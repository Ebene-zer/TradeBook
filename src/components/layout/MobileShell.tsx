import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface MobileShellProps {
  children: ReactNode
  className?: string
}

export function MobileShell({ children, className }: MobileShellProps) {
  return (
    <div
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-[448px] flex-col bg-[#f7faf5]',
        className,
      )}
    >
      {children}
    </div>
  )
}

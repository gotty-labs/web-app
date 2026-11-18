/**
 * Centered state block of `/plus` (Moki «PlusStateBlock»): icon, title, message and an
 * optional action — offer error, activating, slow activation and success. `live`
 * announces it as a polite live region (activation progress). Success shows the brand
 * art instead of an icon well, with a larger title.
 */
'use client'

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'

export function PlusStateBlock({
  icon,
  title,
  message,
  action,
  live = false,
  art = false,
  emphasis = false,
}: {
  icon: ReactNode
  title?: string
  message: string
  action?: ReactNode
  live?: boolean
  /** `icon` is artwork (success): no icon well, page-title-sized title. */
  art?: boolean
  /** Message in the foreground colour (slow activation, which has no title). */
  emphasis?: boolean
}) {
  return (
    <Empty
      // Moki «PlusStateBlock»: 96px / 24px padding on desktop, 72px / 0 on responsive.
      className="flex-none px-0 py-18 md:px-6 md:py-24"
      role={live ? 'status' : undefined}
      aria-live={live ? 'polite' : undefined}
    >
      <EmptyHeader>
        {art ? icon : <EmptyMedia variant="icon">{icon}</EmptyMedia>}
        {title ? (
          <EmptyTitle className={cn(art && 'text-2xl font-semibold')}>{title}</EmptyTitle>
        ) : null}
        <EmptyDescription className={cn(emphasis && 'text-foreground')}>{message}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  )
}

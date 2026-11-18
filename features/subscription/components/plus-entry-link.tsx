/**
 * A link to `/plus?source=…` that resolves the entry per spec 2.1: members navigate;
 * guests stay put and get the auth prompt, continuing to `/plus` once signed in.
 */
'use client'

import type { ComponentProps } from 'react'
import Link from 'next/link'

import { useSession } from '@/features/auth'
import { plusHref, type PaywallEntrySource } from '@/lib/config/paywall'

import { usePlusEntry } from '../hooks/use-plus-entry'

export function PlusEntryLink({
  source,
  onClick,
  ...props
}: { source: PaywallEntrySource } & Omit<ComponentProps<typeof Link>, 'href'>) {
  const { status } = useSession()
  const openPlus = usePlusEntry()

  return (
    <Link
      {...props}
      href={plusHref(source)}
      onClick={(event) => {
        onClick?.(event)
        if (status === 'authenticated') return
        event.preventDefault()
        openPlus(source)
      }}
    />
  )
}

/**
 * `/plus` for a guest (spec 3): the plan belongs to an account, so instead of prices
 * the screen invites to sign in (same pattern as the library's guest state). Signing in
 * from here re-renders `/plus` for the member.
 */
'use client'

import { CircleUserRoundIcon, SparklesIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { authPromptStore } from '@/features/auth'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'

export function PlusGuestState() {
  const dict = useDictionary()
  const t = dict.plus

  return (
    <Empty className="min-h-96 border px-6 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SparklesIcon />
        </EmptyMedia>
        <EmptyTitle>{t['plus.guest.title']}</EmptyTitle>
        <EmptyDescription>{t['plus.guest.message']}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={authPromptStore.show}>
          <CircleUserRoundIcon data-icon="inline-start" />
          {dict.app.actions.signIn}
        </Button>
      </EmptyContent>
    </Empty>
  )
}

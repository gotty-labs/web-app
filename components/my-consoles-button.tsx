/**
 * «My consoles» round button (Moki `LibraryMyConsolesButton/web`): a gamepad with the
 * number of consoles in the saved selection; no indicator while there is none (every
 * console applies). Shared by the feed header and the Library header, so it lives in
 * top-level `components/`. Must be inside `MyConsolesProvider`.
 */
'use client'

import { Gamepad2Icon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useMyConsoles } from '@/hooks/use-my-consoles'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

export function MyConsolesButton({
  testId,
  className,
}: {
  testId: string
  className?: string
}) {
  const t = useDictionary().app.library
  const { selectedConsoleIds, openMyConsoles } = useMyConsoles()
  const count = selectedConsoleIds.length

  return (
    <Button
      type="button"
      variant="secondary"
      size="pill-icon"
      data-testid={testId}
      aria-label={count > 0 ? t.myConsolesCount.replace('{count}', String(count)) : t.myConsolesTitle}
      title={t.myConsolesTitle}
      onClick={openMyConsoles}
      className={cn('relative ring-1 ring-border ring-inset [&_svg]:size-5', className)}
    >
      <Gamepad2Icon aria-hidden />
      {count > 0 ? (
        <Badge
          aria-hidden
          className="ring-background absolute -top-1 -right-1 h-4.5 min-w-4.5 px-1.25 text-micro font-bold tabular-nums ring-2"
        >
          {count}
        </Badge>
      ) : null}
    </Button>
  )
}

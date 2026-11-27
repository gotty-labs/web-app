'use client'

import { BookmarkIcon, LibraryBigIcon } from 'lucide-react'

import { MyConsolesButton } from '@/components/my-consoles-button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { UserGameLibraryStatus } from '@/lib/domain/enums'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'

/**
 * Library header (Moki `LibraryHeader/web`): title, «My consoles» (Library mode only)
 * and the Library / Wishlist toggle. Below `lg` the button sits right of the title and
 * the toggle takes its own row; from `lg` everything shares one row with the button
 * left of the toggle. One button in the DOM, placed by wrapping.
 */
export function LibraryHeader({
  status,
  onStatusChange,
}: {
  status: UserGameLibraryStatus
  onStatusChange: (status: UserGameLibraryStatus) => void
}) {
  const t = useDictionary().app.library

  return (
    <header className="flex flex-wrap items-end gap-4 lg:flex-nowrap lg:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-primary text-xs font-semibold tracking-[0.18em] uppercase">Gotty</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight lg:text-3xl">
          {t.title}
        </h1>
      </div>

      {status === 'SAVED' ? <MyConsolesButton testId="button.library.my_consoles" /> : null}

      <ToggleGroup
        type="single"
        value={status}
        onValueChange={(value) => {
          if (value) onStatusChange(value as UserGameLibraryStatus)
        }}
        variant="outline"
        className="ring-border grid w-full grid-cols-2 rounded-xl bg-transparent p-1 ring-1 lg:w-auto"
      >
        <ToggleGroupItem
          value="SAVED"
          aria-label={t.savedTab}
          className="data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground w-full rounded-lg lg:min-w-36"
        >
          <LibraryBigIcon data-icon="inline-start" />
          {t.savedTab}
        </ToggleGroupItem>
        <ToggleGroupItem
          value="WHITELIST"
          aria-label={t.whitelistTab}
          className="data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground w-full rounded-lg lg:min-w-36"
        >
          <BookmarkIcon data-icon="inline-start" />
          {t.whitelistTab}
        </ToggleGroupItem>
      </ToggleGroup>
    </header>
  )
}

/**
 * «My consoles» sheet (it replaces console visibility and keeps its sheet pattern):
 * bottom on mobile, right on desktop. Lists the whole catalogue in catalogue order;
 * a switch ON means the console is in the selection.
 *
 * Rules (card «Biblioteca como vitrina», 2.10):
 *  - Without a saved selection every switch starts ON; with one, only its consoles.
 *  - «Clear all» turns every switch OFF (disabled when none is ON).
 *  - «Save» is disabled with none ON; with every console ON it saves «no selection»
 *    (`[]`), otherwise the ON ids in catalogue order. Saving the same set is allowed.
 *  - A failed save keeps the sheet open with the user's switches.
 */
'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'

import { AppImage } from '@/components/app-image'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { useIsMobile } from '@/hooks/use-mobile'
import { getFilterOptions } from '@/features/game/services/catalog'
import type { GameFilterOptions } from '@/lib/domain/models'
import { useErrorMessage } from '@/lib/i18n/hooks/use-error-message'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { getOwnedConsoles, setOwnedConsoles } from '../services/profile'

type CatalogConsole = GameFilterOptions['consoles'][number]

type Phase = 'loading' | 'ready' | 'loadFailed'

/** Ids the sheet starts with: the saved ones still in the catalogue, or all of them. */
function initialSelection(catalog: CatalogConsole[], saved: readonly string[]): Set<string> {
  const savedIds = new Set(saved)
  const kept = catalog.filter((item) => savedIds.has(item.id)).map((item) => item.id)
  return new Set(kept.length > 0 ? kept : catalog.map((item) => item.id))
}

export function MyConsolesSheet({
  onClose,
  onLoaded,
  onSaved,
}: {
  onClose: () => void
  /** The selection read when the sheet opened (the shared state retries through it). */
  onLoaded: (consoleIds: readonly string[]) => void
  /** The saved selection (`[]` = every console). */
  onSaved: (consoleIds: readonly string[]) => void
}) {
  const dict = useDictionary()
  const t = dict.app.library
  const toMessage = useErrorMessage()
  const isMobile = useIsMobile()

  const [phase, setPhase] = useState<Phase>('loading')
  const [catalog, setCatalog] = useState<CatalogConsole[]>([])
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [saving, setSaving] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([getFilterOptions(), getOwnedConsoles()])
      .then(([options, owned]) => {
        if (!active) return
        setCatalog(options.consoles)
        setSelected(initialSelection(options.consoles, owned.consoleIds))
        setPhase('ready')
        onLoaded(owned.consoleIds)
      })
      .catch(() => {
        if (active) setPhase('loadFailed')
      })
    return () => {
      active = false
    }
  }, [attempt, onLoaded])

  const retry = useCallback(() => {
    setPhase('loading')
    setAttempt((current) => current + 1)
  }, [])

  const editable = phase === 'ready' && !saving
  const canSave = editable && selected.size > 0

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function save() {
    if (!canSave) return
    const everyConsole = catalog.every((item) => selected.has(item.id))
    const consoleIds = everyConsole
      ? []
      : catalog.filter((item) => selected.has(item.id)).map((item) => item.id)
    setSaving(true)
    try {
      await setOwnedConsoles({ consoleIds })
      onSaved(consoleIds)
      toast.success(t.myConsolesSavedToast)
      onClose()
    } catch (error) {
      toast.error(toMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
    >
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        // Cap height only on the mobile (bottom) sheet; the desktop (right) sheet is
        // full height by default and shouldn't leave a gap.
        className={cn('flex flex-col gap-0 sm:max-w-md', isMobile && 'max-h-[85svh]')}
      >
        <SheetHeader>
          <SheetTitle>{t.myConsolesTitle}</SheetTitle>
          <SheetDescription>{t.myConsolesDescription}</SheetDescription>
        </SheetHeader>

        <div className="flex items-center justify-end px-4">
          <Button
            variant="ghost"
            size="sm"
            data-testid="button.my_consoles.clear_all"
            onClick={() => setSelected(new Set())}
            disabled={!editable || selected.size === 0}
          >
            {t.myConsolesClearAll}
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
          {phase === 'loading'
            ? Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="my-1.5 h-10 w-full" />
              ))
            : null}

          {phase === 'loadFailed' ? (
            <Alert variant="destructive">
              <AlertTitle>{t.myConsolesLoadError}</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-3">
                <Button variant="outline" onClick={retry}>
                  <RefreshCwIcon data-icon="inline-start" />
                  {dict.app.actions.retry}
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}

          {phase === 'ready'
            ? catalog.map((gameConsole, index) => {
                const id = `my-console-${gameConsole.id}`
                return (
                  <Fragment key={gameConsole.id}>
                    <div className="flex min-w-0 items-center gap-3 py-2.5">
                      <AppImage
                        src={gameConsole.media.image}
                        alt=""
                        width={40}
                        height={40}
                        wrapperClassName="size-10 shrink-0 rounded bg-transparent"
                        className="object-contain"
                      />
                      <Label htmlFor={id} className="min-w-0 flex-1 truncate font-normal">
                        {gameConsole.name}
                      </Label>
                      <Switch
                        id={id}
                        data-testid={`toggle.my_consoles.${gameConsole.id}`}
                        className="shrink-0"
                        checked={selected.has(gameConsole.id)}
                        disabled={!editable}
                        onCheckedChange={() => toggle(gameConsole.id)}
                      />
                    </div>
                    {index < catalog.length - 1 ? <Separator className="bg-border/50" /> : null}
                  </Fragment>
                )
              })
            : null}
        </div>

        <SheetFooter>
          <Button data-testid="button.my_consoles.save" onClick={save} disabled={!canSave}>
            {saving ? <Spinner data-icon="inline-start" /> : null}
            {t.myConsolesSave}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

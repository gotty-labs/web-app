/**
 * Detail sheet of a showcase box (Moki `LibraryGameSheet/web`). It replaces the old
 * actions sheet and the card's «…» menu: right side from `lg`, bottom sheet below.
 *
 * Panels: the detail (header, figures, «Available on», «In your lists», actions) and,
 * as before, the progress editor and the list picker with their back button. Every
 * action is optimistic in the owner: the sheet closes as soon as one is chosen (the
 * remove variants after the existing confirmation).
 */
'use client'

import { useState } from 'react'
import { ChevronLeftIcon, PlusIcon, StarIcon } from 'lucide-react'
import Link from 'next/link'

import { AppImage } from '@/components/app-image'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { gameLibraryProgressStateSchema, type GameLibraryProgressState } from '@/lib/domain/enums'
import type { GameLibrary, GameLibraryList } from '@/lib/domain/models'
import type { Dictionary, Locale } from '@/lib/i18n'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { getGameCover } from '../config/images'
import { progressStateBadgeClass, progressStateToggleClass } from '../config/progress-state-styles'
import { DEFAULT_MAX_TIME_TO_BEAT } from '../constants/default-max-time-to-beast.const'
import { useIsCompact } from '../hooks/use-is-compact'
import {
  formatCount,
  formatFullDate,
  formatHours,
  formatRating,
  formatYear,
  timeToBeatHours,
} from '../utils/format'
import { gameGenreLabel, gameProgressStateLabel } from '../utils/labels'
import {
  averageLengthHours,
  fillTemplate,
  progressFigures,
  wishlistShelfOf,
} from '../utils/library-showcase'
import { gamePath } from '../utils/paths'

import { GamePlatforms } from './game-platforms'
import { LibraryListIcon } from './library-list-icon'

type Panel = 'detail' | 'progress' | 'lists'
export type RemoveKind = 'library' | 'whitelist' | 'list'

/** Genres shown as badges in the header (card 2.9). */
const MAX_HEADER_GENRES = 2

export function LibraryGameSheet({
  game,
  mode,
  selectedListId,
  lists,
  open,
  pending,
  onOpenChange,
  onCreateList,
  onRemove,
  onMoveToLibrary,
  onUpdateProgress,
  onUpdateLists,
  onCloseAutoFocus,
}: {
  game: GameLibrary
  mode: 'library' | 'whitelist'
  selectedListId?: string
  lists: GameLibraryList[]
  open: boolean
  pending: boolean
  onOpenChange: (open: boolean) => void
  onCreateList: () => void
  onRemove: (kind: RemoveKind) => void
  onMoveToLibrary: () => void
  onUpdateProgress: (state: GameLibraryProgressState, durationMinutes: number) => void
  onUpdateLists: (listIds: string[]) => void
  /** Where focus goes once the sheet closes (it has no `Trigger` to return to). */
  onCloseAutoFocus?: (event: Event) => void
}) {
  const dict = useDictionary()
  const t = dict.app.library
  const locale = useLocale()
  const compact = useIsCompact()
  const [panel, setPanel] = useState<Panel>('detail')
  const [removeKind, setRemoveKind] = useState<RemoveKind | null>(null)

  const markedCount = game.achievedAchievementsCount
  const warnsAchievements = removeKind === 'library' && markedCount > 0

  function close() {
    setPanel('detail')
    onOpenChange(false)
  }

  function act(action: () => void) {
    action()
    close()
  }

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) close()
        }}
      >
        <SheetContent
          onCloseAutoFocus={onCloseAutoFocus}
          side={compact ? 'bottom' : 'right'}
          className={cn(
            'gap-0 overflow-y-auto',
            compact ? 'max-h-[92svh] rounded-t-2xl' : 'sm:max-w-sm',
          )}
        >
          {panel === 'detail' ? (
            <GameDetailPanel
              game={game}
              mode={mode}
              selectedListId={selectedListId}
              lists={lists}
              pending={pending}
              onUpdateProgress={() => setPanel('progress')}
              onManageLists={() => setPanel('lists')}
              onMoveToLibrary={() => act(onMoveToLibrary)}
              onRemove={setRemoveKind}
            />
          ) : (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-8">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={dict.app.actions.back}
                    onClick={() => setPanel('detail')}
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <div className="min-w-0">
                    <SheetTitle className="truncate">{game.name}</SheetTitle>
                    <SheetDescription>
                      {panel === 'progress' ? t.detailUpdateProgress : t.detailInYourLists}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>
              {panel === 'progress' ? (
                <ProgressPanel
                  game={game}
                  pending={pending}
                  onSave={(state, minutes) => act(() => onUpdateProgress(state, minutes))}
                />
              ) : (
                <ListsPanel
                  game={game}
                  lists={lists}
                  pending={pending}
                  onCreateList={onCreateList}
                  onSave={(listIds) => act(() => onUpdateLists(listIds))}
                />
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={removeKind !== null}
        onOpenChange={(next) => {
          if (!next) setRemoveKind(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {warnsAchievements ? t.removeWithAchievementsTitle : t.confirmRemoveTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {warnsAchievements
                ? fillTemplate(
                    markedCount === 1
                      ? t.removeWithAchievementsMessageOne
                      : t.removeWithAchievementsMessageOther,
                    { count: formatCount(markedCount, locale) },
                  )
                : fillTemplate(
                    removeKind === 'list'
                      ? t.confirmRemoveListDescription
                      : t.confirmRemoveDescription,
                    { game: game.name },
                  )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button.library.remove_cancel">
              {dict.app.actions.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button.library.remove_confirm"
              variant="destructive"
              disabled={pending}
              onClick={() => {
                const kind = removeKind
                setRemoveKind(null)
                if (kind) act(() => onRemove(kind))
              }}
            >
              {t.confirmRemove}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function SectionLabel({ children }: { children: string }) {
  return (
    <h3 className="text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase">
      {children}
    </h3>
  )
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-card ring-border flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg p-3 ring-1 ring-inset">
      <span className="font-pixel text-display-medium font-semibold">{value}</span>
      <span className="text-muted-foreground text-xs">{label}</span>
    </div>
  )
}

function statusPill(
  game: GameLibrary,
  mode: 'library' | 'whitelist',
  dict: Dictionary,
  locale: Locale,
) {
  const t = dict.app.library
  if (mode === 'library') {
    return {
      label: gameProgressStateLabel(dict, game.progress.state),
      className: progressStateBadgeClass[game.progress.state],
    }
  }
  if (wishlistShelfOf(game.status) === 'released') {
    return { label: t.released, className: 'bg-success text-success-foreground' }
  }
  if (!game.releaseDate) return null
  return {
    label: fillTemplate(t.detailReleasesOn, { date: formatFullDate(game.releaseDate, locale) }),
    className: 'bg-warning text-warning-foreground',
  }
}

function GameDetailPanel({
  game,
  mode,
  selectedListId,
  lists,
  pending,
  onUpdateProgress,
  onManageLists,
  onMoveToLibrary,
  onRemove,
}: {
  game: GameLibrary
  mode: 'library' | 'whitelist'
  selectedListId?: string
  lists: GameLibraryList[]
  pending: boolean
  onUpdateProgress: () => void
  onManageLists: () => void
  onMoveToLibrary: () => void
  onRemove: (kind: RemoveKind) => void
}) {
  const dict = useDictionary()
  const t = dict.app.library
  const locale = useLocale()
  const developer = game.companies.develop[0]
  const year = formatYear(game.releaseDate)
  const byline = [developer, year].filter(Boolean).join(' · ')
  const rating = game.rating?.value
  const pill = statusPill(game, mode, dict, locale)
  const figures = progressFigures(game)
  const average = averageLengthHours(game)
  const gameLists = lists.filter((list) => game.lists.some((item) => item.id === list.id))

  return (
    <div className="flex flex-col gap-5 p-4">
      <header className="flex gap-4 pr-8">
        <span className="bg-card shadow-shelf-box relative aspect-shelf-box w-shelf-detail-box shrink-0 overflow-clip rounded-l-xs rounded-r-sm">
          <AppImage
            src={getGameCover(game.cover)}
            alt=""
            fill
            sizes="6rem"
            wrapperClassName="absolute inset-0"
            className="object-cover"
          />
          <span className="shelf-spine w-shelf-spine absolute inset-y-0 left-0" />
          <span className="shelf-gloss absolute inset-0" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start justify-between gap-3">
          <div className="flex w-full flex-col gap-1">
            <SheetTitle className="font-heading line-clamp-2 text-lg/6 font-semibold">
              {game.name}
            </SheetTitle>
            {byline ? (
              <SheetDescription className="text-muted-foreground text-sm">{byline}</SheetDescription>
            ) : null}
            {game.genres.length > 0 || rating != null ? (
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                {game.genres.slice(0, MAX_HEADER_GENRES).map((genre) => (
                  <Badge key={genre} variant="secondary">
                    {gameGenreLabel(dict, genre)}
                  </Badge>
                ))}
                {rating != null ? (
                  <span className="flex items-center gap-1 font-semibold">
                    <StarIcon aria-hidden className="fill-warning text-warning size-3.5" />
                    {formatRating(rating, locale)}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          {pill ? (
            <span
              className={cn(
                'flex h-6 items-center rounded-full px-2.5 text-xs font-semibold',
                pill.className,
              )}
            >
              {pill.label}
            </span>
          ) : null}
        </div>
      </header>

      {mode === 'library' ? (
        game.progress.state === 'NOT_STARTED' ? (
          average !== undefined ? (
            <div className="flex">
              <Figure
                value={`${formatHours(average, locale)} h`}
                label={t.detailAverageLength}
              />
            </div>
          ) : null
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              <Figure
                value={`${formatHours(figures.hoursPlayed, locale)} h`}
                label={t.detailHoursPlayed}
              />
              {figures.percent !== undefined && figures.totalHours !== undefined ? (
                <Figure
                  value={`${Math.round(figures.percent)} %`}
                  label={fillTemplate(t.detailOfTotal, {
                    hours: formatHours(figures.totalHours, locale),
                  })}
                />
              ) : null}
              <Figure
                value={formatCount(game.achievedAchievementsCount, locale)}
                label={t.detailAchievements}
              />
            </div>
            {figures.percent !== undefined ? (
              <span className="bg-muted flex h-1.5 overflow-hidden rounded-full">
                <span
                  className={cn(
                    'h-full rounded-full',
                    progressStateBadgeClass[game.progress.state],
                  )}
                  style={{ width: `${figures.percent}%` }}
                />
              </span>
            ) : null}
          </div>
        )
      ) : null}

      {game.platforms.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <SectionLabel>{t.detailAvailableOn}</SectionLabel>
          <GamePlatforms platforms={game.platforms} />
        </section>
      ) : null}

      {mode === 'library' ? (
        <section className="flex flex-col gap-2.5">
          <SectionLabel>{t.detailInYourLists}</SectionLabel>
          <div className="flex flex-wrap items-center gap-2">
            {gameLists.map((list) => (
              <span
                key={list.id}
                className="bg-muted flex h-8 max-w-full items-center gap-1 rounded-full px-3 text-xs font-medium"
              >
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: list.hexColor }}
                />
                <LibraryListIcon icon={list.icon} className="size-3.5 shrink-0" />
                <span className="truncate">{list.name}</span>
              </span>
            ))}
            <Button
              type="button"
              variant="outline"
              size="pill-sm"
              data-testid="button.library.detail.add_to_list"
              disabled={pending}
              onClick={onManageLists}
              className="border-input border-dashed bg-transparent text-sm"
            >
              <PlusIcon data-icon="inline-start" />
              {gameLists.length > 0 ? t.detailAddToAnotherList : t.detailAddToList}
            </Button>
          </div>
        </section>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {mode === 'library' ? (
            <Button
              data-testid="button.library.detail.update_progress"
              disabled={pending}
              onClick={onUpdateProgress}
              className="min-w-max flex-[1_1_0]"
            >
              {t.detailUpdateProgress}
            </Button>
          ) : (
            <Button
              data-testid="button.library.detail.move_to_library"
              disabled={pending}
              onClick={onMoveToLibrary}
              className="min-w-max flex-[1_1_0]"
            >
              {t.detailMoveToLibrary}
            </Button>
          )}
          {game.slug ? (
            <Button asChild variant="outline" className="min-w-max flex-[1_1_0]">
              <Link
                href={gamePath(game.slug, locale)}
                target="_blank"
                rel="noopener noreferrer"
                prefetch={false}
                data-testid="button.library.detail.view_game"
              >
                {t.detailViewGame}
              </Link>
            </Button>
          ) : null}
        </div>
        {mode === 'library' && selectedListId ? (
          <Button
            variant="ghost"
            size="sm"
            data-testid="button.library.detail.remove_from_list"
            disabled={pending}
            onClick={() => onRemove('list')}
          >
            {t.detailRemoveFromList}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          data-testid="button.library.detail.remove"
          disabled={pending}
          onClick={() => onRemove(mode === 'library' ? 'library' : 'whitelist')}
          className="text-destructive hover:text-destructive"
        >
          {mode === 'library' ? t.detailRemoveFromLibrary : t.detailRemoveFromWishlist}
        </Button>
      </div>
    </div>
  )
}

/** The existing status + hours editor, unchanged (now a panel of the detail sheet). */
function ProgressPanel({
  game,
  pending,
  onSave,
}: {
  game: GameLibrary
  pending: boolean
  onSave: (state: GameLibraryProgressState, durationMinutes: number) => void
}) {
  const dict = useDictionary()
  const t = dict.app.library
  const locale = useLocale()
  const currentHours = (game.progress.duration ?? 0) / 60
  const suggestedMax = game.timeToBeat?.total
    ? timeToBeatHours(game.timeToBeat.total)
    : DEFAULT_MAX_TIME_TO_BEAT
  const maxHours = Math.max(0.5, Math.ceil(Math.max(suggestedMax, currentHours) * 2) / 2)
  const [state, setState] = useState<GameLibraryProgressState>(game.progress.state)
  const [hours, setHours] = useState(Math.min(currentHours, maxHours))

  return (
    <>
      <FieldGroup className="px-4 pb-4">
        <Field>
          <FieldLabel>{t.progressStateLabel}</FieldLabel>
          <ToggleGroup
            type="single"
            value={state}
            onValueChange={(value) => {
              if (value) setState(value as GameLibraryProgressState)
            }}
            variant="outline"
            className="flex-wrap justify-start"
          >
            {gameLibraryProgressStateSchema.options.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                className={cn('font-semibold', progressStateToggleClass[option])}
              >
                {gameProgressStateLabel(dict, option)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <div className="flex items-center justify-between gap-3">
            <FieldLabel>{t.progressDurationLabel}</FieldLabel>
            <output className="text-primary text-sm font-semibold">
              {hours.toLocaleString(locale, { maximumFractionDigits: 1 })} h
            </output>
          </div>
          <div className="relative py-2">
            <div className="pointer-events-none absolute inset-x-2 top-1/2 h-2 -translate-y-1/2">
              {Array.from({ length: Math.max(0, Math.floor(maxHours / 10) - 1) }).map(
                (_, index) => (
                  <span
                    key={index}
                    className="bg-muted-foreground/30 absolute top-0 h-2 w-px"
                    style={{ left: `${((index + 1) * 10 * 100) / maxHours}%` }}
                  />
                ),
              )}
            </div>
            <Slider
              min={0}
              max={maxHours}
              step={0.5}
              value={[hours]}
              onValueChange={(value) => setHours(value[0] ?? 0)}
              aria-label={t.progressDurationLabel}
            />
          </div>
          <p className="text-muted-foreground text-xs">
            {fillTemplate(t.progressDurationHint, {
              hours: maxHours.toLocaleString(locale, { maximumFractionDigits: 1 }),
            })}
          </p>
        </Field>
      </FieldGroup>
      <SheetFooter>
        <Button disabled={pending} onClick={() => onSave(state, Math.round(hours * 60))}>
          {t.saveChanges}
        </Button>
      </SheetFooter>
    </>
  )
}

/** The existing list picker, unchanged (now a panel of the detail sheet). */
function ListsPanel({
  game,
  lists,
  pending,
  onCreateList,
  onSave,
}: {
  game: GameLibrary
  lists: GameLibraryList[]
  pending: boolean
  onCreateList: () => void
  onSave: (listIds: string[]) => void
}) {
  const t = useDictionary().app.library
  const currentListIds = game.lists.map((list) => list.id)
  const [listIds, setListIds] = useState<string[]>(currentListIds)
  const changed =
    listIds.length !== currentListIds.length ||
    listIds.some((listId) => !currentListIds.includes(listId))

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4">
        <Field>
          <FieldLabel>{t.listChoiceLabel}</FieldLabel>
          {lists.length > 0 ? (
            <ToggleGroup
              type="multiple"
              value={listIds}
              disabled={pending}
              onValueChange={setListIds}
              variant="outline"
              orientation="vertical"
              className="w-full items-stretch"
            >
              {lists.map((list) => {
                const selected = listIds.includes(list.id)
                return (
                  <ToggleGroupItem
                    key={list.id}
                    value={list.id}
                    title={list.name}
                    className="w-full min-w-0 justify-start overflow-hidden"
                    style={{
                      borderColor: selected ? list.hexColor : undefined,
                      backgroundColor: selected ? `${list.hexColor}1A` : undefined,
                    }}
                  >
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full border"
                      style={{ backgroundColor: list.hexColor, borderColor: list.hexColor }}
                    />
                    <LibraryListIcon icon={list.icon} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-left">{list.name}</span>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          ) : null}
          <Button variant="outline" className="justify-start" onClick={onCreateList}>
            <PlusIcon data-icon="inline-start" />
            {t.newList}
          </Button>
        </Field>
      </div>
      <SheetFooter>
        <Button disabled={pending || !changed} onClick={() => onSave(listIds)}>
          {t.saveChanges}
        </Button>
      </SheetFooter>
    </>
  )
}

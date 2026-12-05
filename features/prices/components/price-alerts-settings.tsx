/**
 * «Price alerts» block of Settings (card «Precios», §2.10; Moki `SettingsCard/web/
 * price-alerts`). Same width as the other Settings cards.
 *
 *  - Guest → the subtitle + «Sign in». After signing in: the list for a Plus account,
 *    the paywall (`price_alert`) otherwise. Closing the prompt as a guest drops it.
 *  - Free member (or a `403` from the list) → the subtitle + «Unlock with Gotty Plus».
 *  - Plus → the e-mail switch (+ the «no push» notice) and the list: skeletons, empty
 *    state, initial error with retry, items loaded 20 at a time near the end of the
 *    list, and a «load more» error with retry.
 */
'use client'

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CircleUserRoundIcon,
  EllipsisIcon,
  LockIcon,
  RefreshCwIcon,
  Trash2Icon,
} from 'lucide-react'

import { AppImage } from '@/components/app-image'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { authPromptStore, useSession } from '@/features/auth'
import { useSubscriptionState } from '@/features/subscription'
import { plusHref } from '@/lib/config/paywall'
import type { PriceAlert } from '@/lib/domain/models'
import type { Locale } from '@/lib/i18n'
import { localizedPath } from '@/lib/i18n/paths'
import { fillTemplate } from '@/lib/i18n/template'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { usePriceAlerts } from '../hooks/use-price-alerts'
import { formatPrice, offerName } from '../utils/format'

const SKELETON_ROWS = 3

export function PriceAlertsSettings() {
  const dict = useDictionary()
  const t = dict.prices
  const { status: session } = useSession()
  const { status: plan, accountId } = useSubscriptionState()
  const router = useRouter()
  const authOpen = useSyncExternalStore(
    authPromptStore.subscribe,
    authPromptStore.getSnapshot,
    authPromptStore.getServerSnapshot,
  )
  const [plusLost, setPlusLost] = useState<string | null>(null)

  // «Sign in» from this block: once the account and its plan are known, a free account
  // goes to the paywall; a Plus one simply sees its list here.
  const pendingRef = useRef(false)
  const resume = useEffectEvent(() => {
    if (!pendingRef.current) return
    if (session === 'authenticated' && plan !== 'resolving') {
      pendingRef.current = false
      if (plan === 'free') router.push(plusHref('price_alert'))
    } else if (session === 'guest' && !authOpen) {
      pendingRef.current = false
    }
  })
  useEffect(() => resume(), [session, plan, authOpen])

  if (session === 'loading') return null

  const header = (
    <CardHeader>
      <CardTitle>{t['price_alerts.title']}</CardTitle>
      <CardDescription>{t['price_alerts.row.subtitle']}</CardDescription>
    </CardHeader>
  )

  if (session === 'guest' || plan === 'guest') {
    return (
      <Card>
        {header}
        <CardContent>
          <Button
            data-testid="button.price_alerts.login"
            onClick={() => {
              pendingRef.current = true
              authPromptStore.show()
            }}
          >
            <CircleUserRoundIcon data-icon="inline-start" />
            {dict.app.actions.signIn}
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (plan === 'free' || (accountId !== null && plusLost === accountId)) {
    return (
      <Card>
        {header}
        <CardContent>
          <Button asChild data-testid="button.price_alerts.unlock">
            <Link href={plusHref('price_alert')}>
              <LockIcon data-icon="inline-start" />
              {t['price_alerts.locked.cta']}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      {header}
      <CardContent>
        {plan === 'resolving' || !accountId ? (
          <AlertSkeletons />
        ) : (
          <PriceAlertsList key={accountId} onPlusLost={() => setPlusLost(accountId)} />
        )}
      </CardContent>
    </Card>
  )
}

function PriceAlertsList({ onPlusLost }: { onPlusLost: () => void }) {
  const dict = useDictionary()
  const locale = useLocale()
  const t = dict.prices
  const list = usePriceAlerts()
  const [confirm, setConfirm] = useState<PriceAlert | null>(null)

  const plusLost = useEffectEvent(onPlusLost)
  useEffect(() => {
    if (list.phase === 'plus-lost') plusLost()
  }, [list.phase])

  // Next page when the end of the list comes near (stops while one loads or failed).
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null)
  const loadMore = useEffectEvent(() => void list.loadMore())
  const canLoadMore =
    list.phase === 'ready' && Boolean(list.nextCursor) && !list.loadingMore && !list.moreError
  useEffect(() => {
    if (!sentinel || !canLoadMore) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore()
      },
      { rootMargin: '300px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, canLoadMore])

  if (list.phase === 'loading' || list.phase === 'plus-lost') return <AlertSkeletons />

  if (list.phase === 'error') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted-foreground text-xs">{dict.app.feed.error}</p>
        <Button variant="outline" data-testid="button.price_alerts.retry" onClick={list.retry}>
          {dict.app.actions.retry}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-center justify-between gap-4 text-sm leading-none">
          {t['price_alerts.email.title']}
          <Switch
            data-testid="toggle.price_alerts.email"
            checked={list.emailEnabled}
            disabled={list.savingEmail}
            onCheckedChange={(checked) => void list.setEmail(checked)}
          />
        </label>
        {list.pushAvailable ? null : (
          <p data-testid="label.price_alerts.no_push" className="text-warning text-xs">
            {t['price_alerts.email.no_push']}
          </p>
        )}
      </div>

      {list.items.length === 0 ? (
        <Empty className="gap-2 p-0 py-6">
          <EmptyHeader>
            <EmptyTitle>{t['price_alerts.empty.title']}</EmptyTitle>
            <EmptyDescription className="max-w-95">{t['price_alerts.empty.body']}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="outline" data-testid="button.price_alerts.explore">
              <Link href="/home">{t['price_alerts.empty.cta']}</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col">
          {list.items.map((alert) => (
            <PriceAlertItem
              key={alert.gameId}
              alert={alert}
              locale={locale}
              onReactivate={() => void list.reactivate(alert)}
              onDelete={() => setConfirm(alert)}
            />
          ))}
        </ul>
      )}

      {list.loadingMore ? (
        <div className="flex justify-center py-2">
          <Spinner className="text-primary size-5" />
        </div>
      ) : null}
      {list.moreError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">{dict.app.feed.error}</p>
          <Button variant="outline" size="sm" onClick={() => void list.loadMore()}>
            <RefreshCwIcon data-icon="inline-start" />
            {dict.app.actions.retry}
          </Button>
        </div>
      ) : null}
      {canLoadMore ? <div ref={setSentinel} aria-hidden className="h-px" /> : null}

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t['price_alert.delete.confirm_title']}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{dict.app.actions.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (confirm) void list.remove(confirm)
                setConfirm(null)
              }}
            >
              {t['price_alerts.action.delete']}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function PriceAlertItem({
  alert,
  locale,
  onReactivate,
  onDelete,
}: {
  alert: PriceAlert
  locale: Locale
  onReactivate: () => void
  onDelete: () => void
}) {
  const dict = useDictionary()
  const t = dict.prices
  const price = (cents: number) => formatPrice(cents, locale, t)
  const condition =
    alert.condition === 'target' && alert.targetPriceCents !== null
      ? fillTemplate(t['price_alert.condition.target_short'], {
          price: price(alert.targetPriceCents),
        })
      : t['price_alert.condition.any_drop']
  const current = alert.currentLowest
    ? fillTemplate(t['price_alerts.item.current'], {
        price: price(alert.currentLowest.priceCents),
        store: offerName(alert.currentLowest, t),
      })
    : t['price_alert.sheet.no_price']
  const fulfilled = alert.status === 'fulfilled'

  return (
    <li className="border-border flex items-center gap-3 border-t py-2.5 first:border-t-0">
      <a
        href={localizedPath(`/games/${encodeURIComponent(alert.slug)}`, locale)}
        target="_blank"
        rel="noopener"
        data-testid={`button.price_alerts.item.${alert.slug}`}
        className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-3"
      >
        {alert.cover ? (
          <AppImage
            src={alert.cover}
            alt=""
            width={40}
            height={53}
            wrapperClassName="h-13.25 w-10 shrink-0 rounded-sm"
            className="size-full object-cover"
          />
        ) : (
          <div aria-hidden className="bg-muted h-13.25 w-10 shrink-0 rounded-sm" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="line-clamp-2 text-sm font-medium">{alert.name}</p>
          <p className="text-muted-foreground text-xs">{condition}</p>
          <p
            className={cn(
              'text-xs',
              alert.currentLowest ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {current}
          </p>
        </div>
      </a>
      <Badge
        className={cn(
          fulfilled ? 'bg-progress-completed/20 text-foreground' : 'bg-primary/20 text-foreground',
        )}
      >
        {fulfilled ? t['price_alerts.status.fulfilled'] : t['price_alerts.status.active']}
      </Badge>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon-sm"
            data-testid={`menu.price_alerts.item.${alert.slug}`}
            aria-label={fillTemplate(t['price_alerts.action.menu'], { game: alert.name })}
          >
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {fulfilled ? (
            <DropdownMenuItem onSelect={onReactivate}>
              <RefreshCwIcon />
              {t['price_alerts.action.reactivate']}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon />
            {t['price_alerts.action.delete']}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}

function AlertSkeletons() {
  return (
    <ul className="flex flex-col" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className="flex items-center gap-3 py-3">
          <Skeleton className="h-13.25 w-10 shrink-0 rounded-sm" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  )
}

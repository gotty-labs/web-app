/**
 * «Price alert» sheet (card «Precios», §2.7): the detail's sheet pattern — limited
 * centered dialog from tablet, bottom sheet below; Escape, a click outside and the close
 * button dismiss it and focus returns to the block's button. The web has no push, so it
 * never shows the «notifications are off» notice.
 *
 *  - Create: the block's offers; official ones on, key ones off (key ones on when the
 *    member has no official offer).
 *  - Edit: the block's offers plus the saved ones the block no longer returns («No price
 *    right now» when they have none); the saved ones are on.
 *  - Condition: «Any price drop» (default) or «When it costs [amount] or less», the amount
 *    field inline in the sentence, or under it with «…» when it does not fit.
 *  - «Save» is off with no offer, with an empty or out-of-range amount, and (editing an
 *    active alert) with no change. Saving or deleting shows a spinner and locks the
 *    action; `403` (no longer Plus) closes it and opens the paywall.
 */
'use client'

import { useState } from 'react'
import { XIcon } from 'lucide-react'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import type { PriceAlertCondition } from '@/lib/domain/enums'
import { PRICE_ALERT_TARGET_MAX_CENTS, PRICE_ALERT_TARGET_MIN_CENTS } from '@/lib/domain/inputs'
import type { GamePrices, PriceAlert } from '@/lib/domain/models'
import { useErrorMessage } from '@/lib/i18n/hooks/use-error-message'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'

import { deletePriceAlert, isPlusRequired, upsertPriceAlert } from '../services/prices-client'
import { trackPriceAlertCreated, trackPriceAlertDeleted } from '../utils/analytics'
import {
  alertOffers,
  centsToAmountInput,
  parseAmountInput,
  type AlertOfferOption,
} from '../utils/alert'
import { formatPrice, keyPlatformName, offerTestId } from '../utils/format'

import { PriceStoreIcon } from './price-store-icon'

export function PriceAlertDialog({
  slug,
  gameId,
  gameName,
  prices,
  open,
  onOpenChange,
  onSaved,
  onPlusRequired,
}: {
  slug: string
  gameId: string
  gameName: string
  prices: GamePrices
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: (alert: PriceAlert | null) => void
  onPlusRequired: () => void
}) {
  const dict = useDictionary()
  const t = dict.prices

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="prices-sheet gap-0 p-0">
        <DialogHeader className="flex-row items-start justify-between gap-2 p-4 pb-0">
          <div className="flex min-w-0 flex-col gap-0.5">
            <DialogTitle
              data-testid="label.price_alert.title"
              className="text-base/6 font-medium wrap-anywhere"
            >
              {t['price_alert.sheet.title']}
            </DialogTitle>
            <DialogDescription className="wrap-anywhere">{gameName}</DialogDescription>
          </div>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              data-testid="button.price_alert.close"
              aria-label={dict.app.actions.close}
            >
              <XIcon />
            </Button>
          </DialogClose>
        </DialogHeader>
        {open ? (
          <PriceAlertForm
            slug={slug}
            gameId={gameId}
            prices={prices}
            onDone={(alert) => {
              onSaved(alert)
              onOpenChange(false)
            }}
            onPlusRequired={onPlusRequired}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function PriceAlertForm({
  slug,
  gameId,
  prices,
  onDone,
  onPlusRequired,
}: {
  slug: string
  gameId: string
  prices: GamePrices
  onDone: (alert: PriceAlert | null) => void
  onPlusRequired: () => void
}) {
  const dict = useDictionary()
  const locale = useLocale()
  const errorMessage = useErrorMessage()
  const t = dict.prices
  const alert = prices.alert
  const options = alertOffers(prices)

  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(options.filter((option) => option.initiallyOn).map((option) => option.offerId)),
  )
  const [condition, setCondition] = useState<PriceAlertCondition>(alert?.condition ?? 'any_drop')
  const [amount, setAmount] = useState(() =>
    alert?.targetPriceCents ? centsToAmountInput(alert.targetPriceCents, locale) : '',
  )
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const targetCents = condition === 'target' ? parseAmountInput(amount) : null
  const targetValid =
    condition === 'any_drop' ||
    (targetCents !== null &&
      targetCents >= PRICE_ALERT_TARGET_MIN_CENTS &&
      targetCents <= PRICE_ALERT_TARGET_MAX_CENTS)
  const unchanged =
    alert !== null &&
    alert.status === 'active' &&
    alert.condition === condition &&
    (condition === 'any_drop' || alert.targetPriceCents === targetCents) &&
    alert.offers.length === selected.size &&
    alert.offers.every((offer) => selected.has(offer.offerId))
  const canSave = selected.size > 0 && targetValid && !unchanged && busy === null

  const fail = (error: unknown) => {
    if (isPlusRequired(error)) return onPlusRequired()
    toast.error(errorMessage(error))
  }

  const save = async () => {
    if (!canSave) return
    setBusy('save')
    const offerIds = options.map((o) => o.offerId).filter((id) => selected.has(id))
    try {
      const { alert: saved, created } = await upsertPriceAlert(
        slug,
        { offerIds, condition, targetPriceCents: condition === 'target' ? targetCents : null },
        locale,
      )
      if (created) trackPriceAlertCreated(gameId, condition, offerIds.length)
      toast.success(t['price_alert.saved'])
      onDone(saved)
    } catch (error) {
      fail(error)
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    setBusy('delete')
    try {
      await deletePriceAlert(slug)
      trackPriceAlertDeleted(gameId, 'game_detail')
      toast.success(t['price_alert.deleted'])
      onDone(null)
    } catch (error) {
      fail(error)
    } finally {
      setBusy(null)
    }
  }

  const [before, after = ''] = t['price_alert.condition.target'].split('{price}')

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
        <section className="flex flex-col" aria-labelledby="price-alert-stores">
          <h3
            id="price-alert-stores"
            className="text-muted-foreground pb-1 text-xs font-medium uppercase"
          >
            {t['price_alert.sheet.stores']}
          </h3>
          <ul className="flex flex-col">
            {options.map((option) => (
              <AlertOfferRow
                key={option.offerId}
                option={option}
                checked={selected.has(option.offerId)}
                price={
                  option.priceCents === null
                    ? t['price_alert.sheet.no_price']
                    : formatPrice(option.priceCents, locale, t, prices.currency)
                }
                onChange={(on) =>
                  setSelected((previous) => {
                    const next = new Set(previous)
                    if (on) next.add(option.offerId)
                    else next.delete(option.offerId)
                    return next
                  })
                }
              />
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-1" aria-labelledby="price-alert-condition">
          <h3
            id="price-alert-condition"
            className="text-muted-foreground text-xs font-medium uppercase"
          >
            {t['price_alert.sheet.condition']}
          </h3>
          <RadioGroup
            value={condition}
            onValueChange={(value) => setCondition(value as PriceAlertCondition)}
            aria-labelledby="price-alert-condition"
            data-testid="picker.price_alert.condition"
            className="gap-0"
          >
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <RadioGroupItem value="any_drop" />
              {t['price_alert.condition.any_drop']}
            </label>
            {/* Inline sentence when it fits; «When it costs … or less» + field below when not. */}
            <div className="@container">
              <div className="flex min-h-9 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <RadioGroupItem value="target" />
                  <span className="@max-xs:hidden">{before.trim()}</span>
                  <span className="hidden @max-xs:inline">
                    {t['price_alert.condition.target'].replace('{price}', '…')}
                  </span>
                </label>
                <InputGroup className="h-8 w-22 @max-xs:ml-6.5">
                  <InputGroupInput
                    data-testid="field.price_alert.target"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={centsToAmountInput(0, locale)}
                    aria-label={t['price_alert.condition.target'].replace('{price}', '…')}
                    onFocus={() => setCondition('target')}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void save()
                    }}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>€</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                <span className="@max-xs:hidden">{after.trim()}</span>
              </div>
            </div>
          </RadioGroup>
        </section>
      </div>

      <DialogFooter className="mx-0 mb-0 shrink-0 flex-row flex-wrap justify-end gap-2">
        {alert ? (
          <Button
            variant="destructive"
            data-testid="button.price_alert.delete"
            className="mr-auto"
            disabled={busy !== null}
            onClick={() => setConfirmOpen(true)}
          >
            {busy === 'delete' ? <Spinner data-icon="inline-start" /> : null}
            {t['price_alert.delete']}
          </Button>
        ) : null}
        <Button data-testid="button.price_alert.save" disabled={!canSave} onClick={save}>
          {busy === 'save' ? <Spinner data-icon="inline-start" /> : null}
          {alert ? t['price_alert.save_changes'] : t['price_alert.save']}
        </Button>
      </DialogFooter>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t['price_alert.delete.confirm_title']}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{dict.app.actions.cancel}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              {t['price_alerts.action.delete']}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function AlertOfferRow({
  option,
  checked,
  price,
  onChange,
}: {
  option: AlertOfferOption
  checked: boolean
  price: string
  onChange: (checked: boolean) => void
}) {
  const id = `price-alert-offer-${offerTestId(option.offerId)}`
  return (
    <li className="flex min-h-11 items-center gap-3 py-1.5">
      <PriceStoreIcon store={option.store} size="sm" />
      <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer flex-col">
        <span className="text-sm font-medium wrap-anywhere">{option.storeName}</span>
        {option.keyPlatform ? (
          <span className="text-muted-foreground text-xs">
            {keyPlatformName(option.keyPlatform)}
          </span>
        ) : null}
      </label>
      <span className="text-muted-foreground shrink-0 text-sm">{price}</span>
      <Switch
        id={id}
        data-testid={`toggle.price_alert.offer.${offerTestId(option.offerId)}`}
        checked={checked}
        onCheckedChange={onChange}
      />
    </li>
  )
}

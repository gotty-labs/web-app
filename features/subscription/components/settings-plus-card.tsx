/**
 * First card of Settings for members (spec 2.2): free → pitch + «See Gotty Plus»;
 * subscribed → the status line (plan · renewal/end date) + «View subscription». Guests
 * keep their own guest card and enter through the sidebar instead.
 */
'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { plusHref } from '@/lib/config/paywall'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { fillTemplate } from '@/lib/i18n/template'

import { useSubscriptionState } from '../hooks/use-subscription-state'
import { formatSubscriptionDate } from '../utils/format'

export function SettingsPlusCard() {
  const t = useDictionary().plus
  const locale = useLocale()
  const { status, subscription } = useSubscriptionState()
  if (status === 'guest') return null

  const subscribed = status === 'subscribed' && subscription
  let description = t['plus.entry.subtitle.free']
  if (subscribed) {
    const date = formatSubscriptionDate(subscription.expiresAt, locale)
    const promotional = subscription.store === 'promotional'
    const plan = promotional
      ? null
      : subscription.plan === 'annual'
        ? t['plus.status.plan.annual']
        : subscription.plan === 'monthly'
          ? t['plus.status.plan.monthly']
          : null
    const dateLine = !date
      ? null
      : fillTemplate(
          promotional
            ? t['plus.status.promotional']
            : subscription.willRenew
              ? t['plus.status.renews']
              : t['plus.status.ends'],
          { date },
        )
    description = [plan, dateLine].filter(Boolean).join(' · ') || t['plus.entry.subtitle.active']
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t['plus.name']}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" asChild>
          <Link href={plusHref('settings')}>
            {subscribed ? t['plus.settings.cta.active'] : t['plus.settings.cta.free']}
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

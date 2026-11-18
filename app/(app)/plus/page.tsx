/**
 * `/plus` — «Gotty Plus» paywall / status (app zone: session required, noindex via the
 * `(app)` layout, not in the sitemap). Thin mount of the subscription feature's view;
 * `?source=` (read on the client) only feeds analytics.
 */
import { Suspense } from 'react'

import { PlusView } from '@/features/subscription'

export default function PlusPage() {
  return (
    <Suspense>
      <PlusView />
    </Suspense>
  )
}

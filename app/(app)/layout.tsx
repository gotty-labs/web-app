/**
 * Layout for the authenticated `(app)` zone (`/home` and descendants).
 *
 * This is the one place locale detection is allowed to force dynamic rendering
 * (`getServerLocale` reads `headers()`): the app zone is never statically generated,
 * so it's safe here — unlike the root layout or the SEO zone (see AGENTS.md i18n).
 *
 * Provider order (outer→inner): I18n (dict as a prop, so it doesn't re-detect on the
 * client) → Session (hydrates from localStorage) → Tooltip → AuthGate (renders the
 * undismissable AuthModal until authenticated). The Toaster is a global sibling,
 * pinned to dark because the app forces `<html class="dark">` without next-themes.
 */
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ErrorProvider } from '@/contexts/error-provider'
import { StartupProvider } from '@/features/app-config'
import { AuthGate, SessionProvider } from '@/features/auth'
import { AppShell } from '@/features/shell'
import { SubscriptionAdvertisingProvider, SubscriptionProvider } from '@/features/subscription'
import { getDictionary } from '@/lib/i18n'
import { I18nProvider } from '@/lib/i18n/contexts/i18n-provider'
import { getServerLocale } from '@/lib/i18n/server'

import { rootHtmlClassName, rootMetadata, RootContent } from '../_shared'

import '../globals.css'

export const metadata = {
  ...rootMetadata,
  robots: { index: false, follow: false },
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale()
  const dictionary = await getDictionary(locale)

  return (
    <html lang={locale} className={rootHtmlClassName}>
      <body className="flex min-h-full flex-col">
        <RootContent>
          <I18nProvider locale={locale} dictionary={dictionary}>
            <ErrorProvider>
              <SessionProvider>
                <TooltipProvider>
                  <AuthGate>
                    {/* Startup first: it carries this entry's paid-plan state, which
                        decides whether the ad provider may load at all. */}
                    <StartupProvider>
                      <SubscriptionProvider>
                        <SubscriptionAdvertisingProvider>
                          <AppShell>{children}</AppShell>
                        </SubscriptionAdvertisingProvider>
                      </SubscriptionProvider>
                    </StartupProvider>
                  </AuthGate>
                  <Toaster theme="dark" position="top-center" />
                </TooltipProvider>
              </SessionProvider>
            </ErrorProvider>
          </I18nProvider>
        </RootContent>
      </body>
    </html>
  )
}

/**
 * App sidebar (Phase 5, Slice B) — primary navigation for the authenticated zone.
 *
 * Maps `NAV_ITEMS` to `SidebarMenuButton`s (icons + localized labels), marking the
 * active route from `usePathname()`. `collapsible="icon"` keeps it usable as a rail;
 * the tooltip shows the label when collapsed. The footer hosts the `ProfileMenu`.
 */
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { GemIcon, MessageSquareIcon, MonitorIcon } from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { Badge } from '@/components/ui/badge'
import { AdSlot, adPlacement } from '@/features/advertising'
import { appPromotionStore } from '@/features/app-promotion'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { PlusEntryLink } from '@/features/subscription'
import { useMyConsoles } from '@/hooks/use-my-consoles'
import { PLUS_PATH } from '@/lib/config/paywall'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'

import { NAV_ITEMS } from '../config/shell'

import { FeedbackModal } from './feedback-modal'
import { ProfileMenu } from './profile-menu'

export function AppSidebar() {
  const dict = useDictionary()
  const pathname = usePathname()
  const { isMobile, setOpenMobile, state } = useSidebar()
  const { openMyConsoles, selectedConsoleIds } = useMyConsoles()
  const selectedConsoleCount = selectedConsoleIds.length
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  // On mobile the sidebar is an off-canvas sheet; activating any item should dismiss
  // it (navigation or opening a modal). Dismissing an overlay does NOT (handled by the
  // Sheet's onInteractOutside guard).
  const closeMobile = () => setOpenMobile(false)
  const requestAppPromotion = () => appPromotionStore.request()
  const openFeedback = () => {
    setFeedbackOpen(true)
    closeMobile()
  }

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="lg" tooltip={dict.app.brand.name}>
                <Link href="/home" onClick={closeMobile}>
                  <BrandMark wrapperClassName="size-8 rounded-md" sizes="32px" priority />
                  <span className="font-pixel text-base font-semibold">{dict.app.brand.name}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup className="shrink-0">
            <SidebarGroupLabel>{dict.app.nav.games}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV_ITEMS.map((item) => {
                  const label = dict.app.nav[item.key]
                  const active =
                    item.href === '/home'
                      ? pathname === '/home'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`)
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton asChild isActive={active} tooltip={label}>
                        <Link
                          href={item.href}
                          data-testid={`link.nav.${item.key}`}
                          onClick={() => {
                            closeMobile()
                            if (item.href === '/library') requestAppPromotion()
                          }}
                        >
                          <Icon />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className="shrink-0">
            <SidebarGroupLabel>{dict.app.nav.options}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {/* Gotty Plus: first option, in the brand primary to stand apart. Guests
                    get the auth prompt first (see `PlusEntryLink`). */}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === PLUS_PATH}
                    tooltip={dict.plus['plus.name']}
                    className="font-semibold text-primary hover:text-primary active:text-primary data-active:text-primary"
                  >
                    <PlusEntryLink
                      source="sidebar"
                      data-testid="link.nav.plus"
                      onClick={closeMobile}
                    >
                      <GemIcon />
                      <span>{dict.plus['plus.name']}</span>
                    </PlusEntryLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    data-testid="profile.my-consoles"
                    onClick={() => {
                      openMyConsoles()
                      closeMobile()
                    }}
                    tooltip={dict.app.library.myConsolesTitle}
                  >
                    <MonitorIcon />
                    <span>{dict.app.library.myConsolesTitle}</span>
                  </SidebarMenuButton>
                  {selectedConsoleCount > 0 && (
                    <SidebarMenuBadge>
                      <Badge>{selectedConsoleCount}</Badge>
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={openFeedback} tooltip={dict.app.nav.feedback}>
                    <MessageSquareIcon />
                    <span>{dict.app.nav.feedback}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {!isMobile && state === 'expanded' ? (
            <AdSlot
              placement={adPlacement.sidebar}
              label={dict.app.advertising.label}
              className="min-h-max flex-1 rounded-lg border border-sidebar-border bg-sidebar-accent/30 p-2"
            />
          ) : null}
        </SidebarContent>

        <SidebarFooter className="shrink-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <ProfileMenu />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        {/* Clickable edge rail to expand/collapse on desktop (Cmd/Ctrl+B also toggles). */}
        <SidebarRail />
      </Sidebar>

      {feedbackOpen && <FeedbackModal onClose={() => setFeedbackOpen(false)} />}
    </>
  )
}

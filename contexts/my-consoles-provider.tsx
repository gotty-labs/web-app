/**
 * «My consoles» — the member's single console setting (it replaces console visibility).
 * Shared state several surfaces follow: the count badges of the feed and Library
 * buttons and the sidebar entry, the console discs on the Library boxes, and the feed,
 * which reloads on `revision` after a save. It also owns the one sheet any of them
 * opens.
 *
 * The selection is read once per member (`GET /profile/owned-consoles`) and kept in
 * memory only. Guests never trigger the request; opening the sheet as a guest shows the
 * auth prompt. A failed read behaves as «no saved selection» (every console, no badge)
 * and the sheet reads it again when it opens.
 */
'use client'

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { appPromotionStore } from '@/features/app-promotion'
import { authPromptStore, useSession } from '@/features/auth'
import { getOwnedConsoles, MyConsolesSheet } from '@/features/profile'

export interface MyConsolesContextValue {
  /** Saved selection; empty while there is none (every console applies) or it is unknown. */
  selectedConsoleIds: readonly string[]
  openMyConsoles: () => void
  /** Bumps after every save so the feed reloads with the new selection. */
  revision: number
}

export const MyConsolesContext = createContext<MyConsolesContextValue | null>(null)

const NO_SELECTION: readonly string[] = []

type Loaded = { member: string; consoleIds: readonly string[] }

export function MyConsolesProvider({ children }: { children: ReactNode }) {
  const { status, user } = useSession()
  const member = status === 'authenticated' && user ? user.id : null
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [open, setOpen] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!member) return
    let active = true
    getOwnedConsoles()
      .then(({ consoleIds }) => {
        if (active) setLoaded({ member, consoleIds })
      })
      .catch(() => {
        // Unknown selection: discs as «every console» and no badge until a read works.
      })
    return () => {
      active = false
    }
  }, [member])

  const selectedConsoleIds = member && loaded?.member === member ? loaded.consoleIds : NO_SELECTION

  const openMyConsoles = useCallback(() => {
    if (!member) {
      authPromptStore.show()
      return
    }
    if (!appPromotionStore.request(() => setOpen(true))) setOpen(true)
  }, [member])

  const handleLoaded = useCallback(
    (consoleIds: readonly string[]) => {
      if (member) setLoaded({ member, consoleIds })
    },
    [member],
  )

  const handleSaved = useCallback(
    (consoleIds: readonly string[]) => {
      if (member) setLoaded({ member, consoleIds })
      setRevision((current) => current + 1)
    },
    [member],
  )

  const value = useMemo<MyConsolesContextValue>(
    () => ({ selectedConsoleIds, openMyConsoles, revision }),
    [selectedConsoleIds, openMyConsoles, revision],
  )

  return (
    <MyConsolesContext value={value}>
      {children}
      {open && member ? (
        <MyConsolesSheet
          onClose={() => setOpen(false)}
          onLoaded={handleLoaded}
          onSaved={handleSaved}
        />
      ) : null}
    </MyConsolesContext>
  )
}

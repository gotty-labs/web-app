/**
 * Library screen as a showcase (card «Biblioteca como vitrina»). Member-only like in
 * the native apps: guests get `LibraryGuestState` and no library or «My consoles»
 * endpoint is ever called for them.
 *
 * The view lives in the URL (reloadable and shareable): `/library` (shelves by status),
 * `?mode=whitelist`, `?listId=<id>` and `?shelf=<group>` («See all»). The header, the
 * Library/Wishlist toggle and the list chips stay mounted; the showcase below is keyed
 * by view so each view loads clean.
 */
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { AppTopBar } from '@/components/app-top-bar'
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
import { Spinner } from '@/components/ui/spinner'
import { useSession } from '@/features/auth'
import type { UserGameLibraryStatus } from '@/lib/domain/enums'
import type { GameLibraryList } from '@/lib/domain/models'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'

import type { LibraryView } from '../hooks/use-library-showcase'
import { useLibraryLists } from '../hooks/use-library-lists'
import type { LibraryShelfGroup } from '../utils/library-showcase'

import { CreateLibraryListSheet } from './create-library-list-sheet'
import { LibraryGuestState } from './library-guest-state'
import { LibraryHeader } from './library-header'
import { LibraryListSelector } from './library-list-selector'
import { LibraryShowcase } from './library-showcase'

function viewKey(view: LibraryView): string {
  if (view.kind === 'list') return `list:${view.listId}`
  if (view.kind === 'shelf') return `shelf:${view.group}`
  return view.kind
}

function viewUrl(view: LibraryView): string {
  if (view.kind === 'whitelist') return '/library?mode=whitelist'
  if (view.kind === 'list') return `/library?listId=${encodeURIComponent(view.listId)}`
  if (view.kind === 'shelf') return `/library?shelf=${view.group}`
  return '/library'
}

export function GameLibrary({ view }: { view: LibraryView }) {
  const { status } = useSession()
  return status === 'authenticated' ? <MemberLibrary view={view} /> : <LibraryGuestState />
}

function MemberLibrary({ view }: { view: LibraryView }) {
  const router = useRouter()
  const dict = useDictionary()
  const t = dict.app.library
  const { lists, loading: listsLoading, create, remove: deleteList, refresh } = useLibraryLists()

  const [createOpen, setCreateOpen] = useState(false)
  const [listToDelete, setListToDelete] = useState<GameLibraryList | null>(null)
  const [deleteListPending, setDeleteListPending] = useState(false)

  const status: UserGameLibraryStatus = view.kind === 'whitelist' ? 'WHITELIST' : 'SAVED'
  const selectedListId = view.kind === 'list' ? view.listId : undefined

  function go(next: LibraryView) {
    if (viewKey(next) === viewKey(view)) return
    router.replace(viewUrl(next), { scroll: false })
  }

  function changeStatus(next: UserGameLibraryStatus) {
    go(next === 'WHITELIST' ? { kind: 'whitelist' } : { kind: 'library' })
  }

  function changeList(listId?: string) {
    go(listId ? { kind: 'list', listId } : { kind: 'library' })
  }

  function seeAll(group: LibraryShelfGroup) {
    router.push(viewUrl({ kind: 'shelf', group }))
  }

  async function confirmDeleteList() {
    if (!listToDelete || deleteListPending) return
    const list = listToDelete
    setDeleteListPending(true)
    try {
      await deleteList(list.id)
      if (selectedListId === list.id) changeList(undefined)
      setListToDelete(null)
      toast.success(t.listDeletedToast)
    } catch {
      toast.error(t.actionFailed)
    } finally {
      setDeleteListPending(false)
    }
  }

  return (
    <>
      <AppTopBar />
      {/* Moki `LibraryMain`: header and list chips 24px apart; the showcase starts
          20px below them on mobile (the main's bottom padding) and 24px from `md`. */}
      <main className="flex min-w-0 flex-col gap-5 p-4 pb-5 md:gap-6 md:p-6">
        {view.kind === 'shelf' ? null : (
          <div className="flex min-w-0 flex-col gap-6">
            <LibraryHeader status={status} onStatusChange={changeStatus} />
            {status === 'SAVED' ? (
              <LibraryListSelector
                lists={lists}
                selectedListId={selectedListId}
                loading={listsLoading}
                onSelect={changeList}
                onCreate={() => setCreateOpen(true)}
                onDelete={setListToDelete}
              />
            ) : null}
          </div>
        )}

        <LibraryShowcase
          key={viewKey(view)}
          view={view}
          lists={lists}
          onListsChanged={() => void refresh()}
          onCreateList={create}
          onSeeAll={seeAll}
        />
      </main>

      <CreateLibraryListSheet
        open={createOpen}
        existingLists={lists}
        onOpenChange={setCreateOpen}
        onCreate={create}
        onCreated={(list) => changeList(list.id)}
        showGameSearch
        sourceScreen="library"
      />

      <AlertDialog
        open={listToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteListPending) setListToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteListTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteListDescription.replace('{list}', listToDelete?.name ?? '')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteListPending}>
              {dict.app.actions.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteListPending}
              onClick={(event) => {
                event.preventDefault()
                void confirmDeleteList()
              }}
            >
              {deleteListPending ? <Spinner data-icon="inline-start" /> : null}
              {t.deleteList}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

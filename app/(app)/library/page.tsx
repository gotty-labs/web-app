/**
 * Library — the member's saved games and wishlist as a showcase (card «Biblioteca como
 * vitrina»). Thin mount: the URL picks the view and `GameLibrary` owns everything else.
 *
 *  - `/library` → Library shelves by status · `?mode=whitelist` → Wishlist shelves
 *  - `?listId=<id>` → a list's showcase · `?shelf=playing|not-started|completed` → «See all»
 *
 * `shelf` only applies in Library mode without a list; unknown values are ignored.
 */
import { GameLibrary, parseShelfParam, type LibraryView } from '@/features/game'

type Query = { mode?: string | string[]; listId?: string | string[]; shelf?: string | string[] }

function parseView(query: Query): LibraryView {
  if (query.mode === 'whitelist') return { kind: 'whitelist' }
  if (typeof query.listId === 'string' && query.listId) return { kind: 'list', listId: query.listId }
  const group = parseShelfParam(query.shelf)
  return group ? { kind: 'shelf', group } : { kind: 'library' }
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Query> }) {
  return <GameLibrary view={parseView(await searchParams)} />
}

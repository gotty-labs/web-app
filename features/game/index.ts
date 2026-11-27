/** Public surface of the game feature (catalog + user library clients). */
export { getFeed, getFilterOptions, searchGames, getGamesBySection } from './services/catalog'
export {
  getGameLibraryState,
  getLibraryLists,
  createLibraryList,
  getLibrary,
  getLibrarySummary,
  updateLibraryList,
  syncGameLibraryLists,
  deleteLibraryList,
  storeGameInLibrary,
  removeGameFromLibrary,
} from './services/library'
export { getSitemapEntries, getPublicGame, SEO_REVALIDATE_SECONDS } from './services/seo'

// UI (Phase 5). Domain card/badge components stay imported by path within the
// feature; `GameFeed` is the page-level surface the (app) routes mount.
export { GameFeed } from './components/game-feed'
export { GameSearch } from './components/game-search'
export { GameLibrary } from './components/game-library'
export type { LibraryView } from './hooks/use-library-showcase'
export { parseShelfParam } from './utils/library-showcase'
export { ProgressUpdateModal } from './components/progress-update-modal'

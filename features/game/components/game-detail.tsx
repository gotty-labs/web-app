/**
 * Public game detail shared by the en/es SEO pages (Option B). Server Component (no
 * token): fetches the public game + the dictionary, both statically cacheable (no
 * `headers()`), so the page stays SSG.
 *
 * It renders a full-bleed hero (artwork background + framed cover) and a stack of
 * content sections. The server resolves every enum/date to a localized string and
 * hands the interactive pieces (library menu, media gallery, release calendar,
 * storyline, DLC, achievements) compact plain-object view-models. `GameDetailProviders`
 * wraps the page with the client providers its interactive pieces share (session,
 * i18n, this game's library state); library writes sit under the hero title and the
 * rating summary leads the content. Hidden achievements reach the page without their
 * content (no spoilers in the HTML or the serialized props).
 */
import { notFound } from 'next/navigation'

import { getDictionary, type Locale } from '@/lib/i18n'

import type { GameReleaseDate } from '@/lib/domain/models'

import { getGameCover } from '../config/images'
import { findPublicGame } from '../services/seo'
import { buildAchievementsView } from '../utils/achievements'
import { gameRegionLabel, gameReleaseStatusLabel } from '../utils/labels'
import {
  formatFullDate,
  formatMediumDate,
  formatRating,
  formatTimeToBeat,
  formatYear,
  parseIsoDate,
} from '../utils/format'
import { youtubeId } from '../utils/media'
import { GamePrices } from '@/features/prices'

import { DetailSection } from './detail-section'
import { ExpandableText } from './expandable-text'
import { GameAchievements } from './game-achievements'
import { GameAdditionalContent, type DlcItem } from './game-additional-content'
import { GameDetailAdLayout } from './game-detail-ad-layout'
import { GameDetailAdvertising } from './game-detail-advertising'
import { GameDetailProviders } from './game-detail-providers'
import { GameEngines } from './game-engines'
import { GameHero } from './game-hero'
import { GameLibraryActions } from './game-library-actions'
import { GameLanguages } from './game-languages'
import { GameMediaGallery } from './game-media-gallery'
import { GamePlatforms } from './game-platforms'
import { GameRatingSummary } from './game-rating-summary'
import { GameRelatedSection } from './game-related-section'
import { GameReleaseDates, type ReleaseRow } from './game-release-dates'
import { GameTags } from './game-tags'
import { GameTimeToBeat, type TimeToBeatEntry } from './game-time-to-beat'
import { StorylineDialog } from './storyline-dialog'

/** Earliest release across consoles/regions — the date a visitor asks about. */
function earliestRelease(releases: GameReleaseDate[]): string | undefined {
  const dated = releases
    .map((release) => ({ iso: release.date, time: parseIsoDate(release.date)?.toMillis() }))
    .filter((entry): entry is { iso: string; time: number } => entry.time !== undefined)
  if (dated.length === 0) return undefined
  return dated.reduce((min, entry) => (entry.time < min.time ? entry : min)).iso
}

/** Ascending by date (undated last), for release lists. */
function byDateAsc(a: GameReleaseDate, b: GameReleaseDate): number {
  return (
    (parseIsoDate(a.date)?.toMillis() ?? Infinity) - (parseIsoDate(b.date)?.toMillis() ?? Infinity)
  )
}

export async function GameDetail({ slug, locale }: { slug: string; locale: Locale }) {
  const [game, dict] = await Promise.all([findPublicGame(slug, locale), getDictionary(locale)])
  if (!game) notFound()

  const t = dict.app.detail
  const releaseIso = earliestRelease(game.releaseDates)
  // Same visibility rule as the rating summary: a score with at least one vote.
  const ratingLabel =
    game.rating?.value != null && (game.rating.quantity ?? 0) > 0
      ? formatRating(game.rating.value, locale)
      : undefined

  // --- view-models for the client islands (localized strings, plain objects) ---
  const releaseRows: ReleaseRow[] = [...game.releaseDates]
    .sort(byDateAsc)
    .map((release, index) => ({
      id: String(index),
      dateIso: release.date,
      dateLabel: formatMediumDate(release.date, locale) || release.date,
      consoleName: release.console.name,
      consoleImage: release.console.media.image,
      regionLabel: gameRegionLabel(dict, release.region),
      statusLabel: release.status ? gameReleaseStatusLabel(dict, release.status) : undefined,
    }))

  const buildDlcItems = (source: typeof game.dlcs): DlcItem[] =>
    source.map((item, index) => ({
      id: String(index),
      name: item.name,
      cover: item.cover,
      releases: [...item.releases].sort(byDateAsc).map((release, j) => ({
        id: String(j),
        dateIso: release.date,
        dateLabel: formatMediumDate(release.date, locale) || release.date,
        consoleName: release.console.name,
        regionLabel: gameRegionLabel(dict, release.region),
        statusLabel: release.status ? gameReleaseStatusLabel(dict, release.status) : undefined,
      })),
    }))
  const expansions = buildDlcItems(game.expansions)
  const dlcs = buildDlcItems(game.dlcs)

  const ttb = game.timeToBeat
  const timeToBeatEntries: TimeToBeatEntry[] = [
    ttb?.quick ? { kind: 'quick' as const, label: t.timeToBeatQuick, seconds: ttb.quick } : null,
    ttb?.average
      ? { kind: 'average' as const, label: t.timeToBeatAverage, seconds: ttb.average }
      : null,
    ttb?.total ? { kind: 'total' as const, label: t.timeToBeatTotal, seconds: ttb.total } : null,
  ]
    .filter((entry): entry is Omit<TimeToBeatEntry, 'value'> => entry !== null)
    .map((entry) => ({ ...entry, value: formatTimeToBeat(entry.seconds) }))

  const achievements = buildAchievementsView(game.achievements, locale, dict)
  // Analytics metadata for `game_added` (library actions and the first achievement mark).
  const addedMetadata = {
    id: game.id,
    name: game.name,
    genres: game.genres,
    platforms: game.platforms.map(({ id }) => ({ id })),
  }

  const artworks = game.media?.artworks ?? []
  const screenshots = game.media?.screenshots ?? []
  const videoIds = (game.media?.videos ?? [])
    .map(youtubeId)
    .filter((id): id is string => id !== null)
  const hasMedia = artworks.length + screenshots.length + videoIds.length > 0

  const facts = [
    releaseIso ? { label: t.releaseDate, value: formatFullDate(releaseIso, locale) } : null,
    game.companies.develop.length > 0
      ? { label: t.developer, value: game.companies.develop.join(', ') }
      : null,
    game.companies.publish.length > 0
      ? { label: t.publisher, value: game.companies.publish.join(', ') }
      : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null)

  return (
    <GameDetailAdvertising>
      <GameDetailProviders slug={slug} locale={locale} dictionary={dict}>
        <main>
          <GameHero
            game={game}
            dict={dict}
            releaseYear={formatYear(releaseIso)}
            actions={
              <GameLibraryActions
                game={addedMetadata}
                slug={slug}
                cover={getGameCover(game.media?.cover)}
                rating={ratingLabel}
              />
            }
          />

          <GameDetailAdLayout label={dict.app.advertising.label}>
            <div className="flex flex-col gap-10">
              <GameRatingSummary rating={game.rating} dict={dict} locale={locale} />

              {(game.description || game.storyline) && (
                <DetailSection
                  title={t.about}
                  action={
                    game.storyline ? (
                      <StorylineDialog
                        storyline={game.storyline}
                        title={t.storyline}
                        triggerLabel={t.readStoryline}
                      />
                    ) : undefined
                  }
                >
                  {game.description ? (
                    <ExpandableText
                      text={game.description}
                      moreLabel={t.showMore}
                      lessLabel={t.showLess}
                    />
                  ) : null}
                </DetailSection>
              )}

              {facts.length > 0 && (
                <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
                  {facts.map((fact) => (
                    <div key={fact.label} className="flex flex-col gap-0.5">
                      <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                      <dd className="font-medium">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {(game.genres.length > 0 || game.themes.length > 0 || game.ageRating.length > 0) && (
                <GameTags
                  dict={dict}
                  genres={game.genres}
                  themes={game.themes}
                  ageRatings={game.ageRating}
                />
              )}

              {hasMedia && (
                <DetailSection title={t.media}>
                  <GameMediaGallery
                    artworks={artworks}
                    screenshots={screenshots}
                    videoIds={videoIds}
                    labels={{
                      title: t.media,
                      viewGallery: t.viewGallery,
                      all: dict.app.search.all,
                      artworks: t.mediaArtworks,
                      screenshots: t.mediaScreenshots,
                      videos: t.mediaVideos,
                      play: t.playVideo,
                      fullscreen: t.fullscreen,
                      previous: t.previous,
                      next: t.next,
                    }}
                  />
                </DetailSection>
              )}

              <GamePrices slug={slug} gameId={game.id} gameName={game.name} />

              {game.platforms.length > 0 && (
                <DetailSection title={t.platforms}>
                  <GamePlatforms platforms={game.platforms} />
                </DetailSection>
              )}

              {releaseRows.length > 0 && (
                <DetailSection title={t.releases}>
                  <GameReleaseDates
                    rows={releaseRows}
                    labels={{
                      gameName: game.name,
                      releasesTitle: t.releases,
                      seeAll: t.seeAll,
                      addToCalendar: t.addToCalendar,
                      appleCalendar: t.appleCalendar,
                      googleCalendar: t.googleCalendar,
                    }}
                  />
                </DetailSection>
              )}

              {game.engines.length > 0 && (
                <DetailSection title={t.engines}>
                  <GameEngines engines={game.engines} />
                </DetailSection>
              )}

              {/* Canonical tail (shared with iOS/Android): achievements → time to beat →
                  languages → expansions/DLCs → related. Absent sections render nothing,
                  so the column's gap never leaves a hole. */}
              {achievements && (
                <DetailSection title={t.achievements.title}>
                  <GameAchievements
                    view={achievements}
                    slug={slug}
                    locale={locale}
                    game={addedMetadata}
                  />
                </DetailSection>
              )}

              {timeToBeatEntries.length > 0 && (
                <DetailSection title={t.timeToBeat}>
                  <GameTimeToBeat entries={timeToBeatEntries} />
                </DetailSection>
              )}

              <GameLanguages
                dict={dict}
                languages={game.languages}
                locale={locale}
                gameId={game.id}
              />

              {(expansions.length > 0 || dlcs.length > 0) && (
                <GameAdditionalContent
                  expansions={expansions}
                  dlcs={dlcs}
                  labels={{
                    expansions: t.expansions,
                    dlcs: t.dlcs,
                    releasesTitle: t.releases,
                    addToCalendar: t.addToCalendar,
                    appleCalendar: t.appleCalendar,
                    googleCalendar: t.googleCalendar,
                  }}
                />
              )}

              {/* Always the last block; hidden under the minimum (handled inside). */}
              <GameRelatedSection
                key={game.id}
                sourceGameId={game.id}
                games={game.related}
                locale={locale}
                dictionary={dict}
              />
            </div>
          </GameDetailAdLayout>
        </main>
      </GameDetailProviders>
    </GameDetailAdvertising>
  )
}

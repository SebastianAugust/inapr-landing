import { useMemo, useRef, useState } from 'react'
import type { Publication, PublicationKind } from '@/data'
import { getPublications } from '@/data/api'
import { useLazyData } from '@/hooks/useLazyData'
import { useI18n } from '@/i18n/useI18n'
import { fold, matchesAll, queryTerms } from '@/lib/search'
import { buttonGhost, buttonSmall, chip, cx, fieldLabel, meta } from '@/lib/ui'
import { LoadNotice } from './LoadNotice'
import { Pagination } from './Pagination'
import { SearchField } from './SearchField'
import { Tag } from './Tag'

const PAGE_SIZE = 15
const ALL = 'all'
const KINDS: PublicationKind[] = ['Prosiding', 'Jurnal', 'Lainnya']

/** Daftar publikasi /publikasi: pencarian, filter jenis dan tahun, paginasi. Data dari getPublications() (API usulan). */
export function PublicationList() {
  const { t } = useI18n()
  const c = t.publikasiPage
  const rootRef = useRef<HTMLDivElement>(null)
  const state = useLazyData(getPublications, rootRef)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<string>(ALL)
  const [year, setYear] = useState<string>(ALL)
  const [page, setPage] = useState(0)

  const entries = useMemo(
    () =>
      state.status === 'ready'
        ? state.data.items.map((item) => ({ item, key: fold(`${item.title} ${item.authors} ${item.venue}`) }))
        : [],
    [state],
  )
  const years = useMemo(() => {
    const set = new Set<number>()
    for (const { item } of entries) if (item.year !== null) set.add(item.year)
    return [...set].sort((a, b) => b - a).map(String)
  }, [entries])
  const kinds = useMemo(() => KINDS.filter((value) => entries.some(({ item }) => item.kind === value)), [entries])

  const results = useMemo(() => {
    const terms = queryTerms(query)
    return entries.filter(
      ({ item, key }) =>
        (kind === ALL || item.kind === kind) && (year === ALL || String(item.year) === year) && matchesAll(key, terms),
    )
  }, [entries, query, kind, year])

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const start = current * PAGE_SIZE
  const visible = results.slice(start, start + PAGE_SIZE)

  const onPage = (next: number) => {
    setPage(next)
    const el = rootRef.current
    if (!el) return
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    if (el.getBoundingClientRect().top < offset) el.scrollIntoView({ block: 'start' })
  }

  const none = state.status === 'ready' && entries.length === 0

  return (
    <div ref={rootRef} className="min-h-96">
      {!none && (
        <div className="mb-4 grid gap-4">
          <div className="max-w-xl">
            <SearchField
              id="publikasi-cari"
              label={c.searchLabel}
              placeholder={c.searchPlaceholder}
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(0)
              }}
            />
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            {kinds.length > 1 && (
              <fieldset className="js-only m-0 min-w-0 border-0 p-0">
                <legend className={cx(fieldLabel, 'mb-1.5 p-0')}>{c.kindLabel}</legend>
                <div className="flex flex-wrap gap-2">
                  {[ALL, ...kinds].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={kind === value}
                      onClick={() => {
                        setKind(value)
                        setPage(0)
                      }}
                      className={chip}
                    >
                      {value === ALL ? c.allKinds : c.kinds[value as PublicationKind]}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {years.length > 1 && (
              <fieldset className="js-only m-0 min-w-0 border-0 p-0">
                <legend className={cx(fieldLabel, 'mb-1.5 p-0')}>{c.yearLabel}</legend>
                <div className="flex flex-wrap gap-2">
                  {[ALL, ...years].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={year === value}
                      onClick={() => {
                        setYear(value)
                        setPage(0)
                      }}
                      className={chip}
                    >
                      {value === ALL ? c.allYears : value}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </div>
      )}

      {state.status !== 'ready' ? (
        <LoadNotice status={state.status} />
      ) : none ? (
        <output className="block text-[1rem] text-muted">{c.none}</output>
      ) : (
        <>
          <output className="mb-3 block text-[0.92rem] text-muted">
            {results.length ? c.showing(start + 1, start + visible.length, results.length) : c.empty}
          </output>
          <ul className="m-0 list-none border-t border-line p-0">
            {visible.map(({ item }) => (
              <li key={item.id} className="border-b border-line">
                <PublicationRow item={item} heading="h2" />
              </li>
            ))}
          </ul>
          <Pagination label={c.paginationLabel} page={current} pages={pages} onChange={onPage} />
        </>
      )}
    </div>
  )
}

/** Satu baris publikasi (daftar /publikasi dan home #publikasi). */
export function PublicationRow({ item, heading: Heading }: { item: Publication; heading: 'h2' | 'h3' }) {
  const { t } = useI18n()
  const c = t.publikasiPage
  const sub = [item.authors, item.venue].filter(Boolean).join(' · ')

  return (
    <div className="grid items-baseline gap-x-5 gap-y-1 py-4 md:grid-cols-[5rem_minmax(0,1fr)_auto]">
      <span className="font-heading text-2xl font-light text-muted">
        {item.year ?? <span className="sr-only">{c.undated}</span>}
      </span>
      <div className="min-w-0">
        <Heading className="mb-1 text-[1.1rem] leading-snug font-medium break-words">{item.title}</Heading>
        <p className={cx(meta, 'break-words')}>
          {sub && `${sub} · `}
          <Tag>{c.kinds[item.kind]}</Tag>
        </p>
      </div>
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cx(buttonGhost, buttonSmall, 'justify-self-start')}
        >
          {c.open}
          <span className="sr-only">
            : {item.title} ({t.common.newTab})
          </span>
        </a>
      )}
    </div>
  )
}

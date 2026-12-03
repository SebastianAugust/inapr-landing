import { useMemo, useRef, useState } from 'react'
import { getNews } from '@/data/api'
import { useLazyData } from '@/hooks/useLazyData'
import { useI18n } from '@/i18n/useI18n'
import { fold, matchesAll, queryTerms } from '@/lib/search'
import { LoadNotice } from './LoadNotice'
import { NewsCard } from './NewsCard'
import { Pagination } from './Pagination'
import { SearchField } from './SearchField'

const PAGE_SIZE = 9

/** Daftar berita /berita: pencarian + paginasi. Data dari getNews() (API usulan), dimuat saat daftar mendekati layar. */
export function NewsList() {
  const { t } = useI18n()
  const c = t.beritaPage
  const rootRef = useRef<HTMLDivElement>(null)
  const state = useLazyData(getNews, rootRef)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  const entries = useMemo(
    () =>
      state.status === 'ready'
        ? state.data.items.map((item) => ({ item, key: fold(`${item.title} ${item.summary} ${item.author}`) }))
        : [],
    [state],
  )
  const results = useMemo(() => {
    const terms = queryTerms(query)
    return entries.filter((entry) => matchesAll(entry.key, terms))
  }, [entries, query])

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const start = current * PAGE_SIZE
  const visible = results.slice(start, start + PAGE_SIZE)

  // Ganti halaman dari tombol di bawah: bawa awal daftar kembali ke layar.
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
        <div className="mb-4 max-w-xl">
          <SearchField
            id="berita-cari"
            label={c.searchLabel}
            placeholder={c.searchPlaceholder}
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(0)
            }}
          />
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
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
            {visible.map(({ item }) => (
              <li key={item.slug}>
                <NewsCard item={item} />
              </li>
            ))}
          </ul>
          <Pagination label={c.paginationLabel} page={current} pages={pages} onChange={onPage} />
        </>
      )}
    </div>
  )
}

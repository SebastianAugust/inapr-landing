import { useEffect, useState, useSyncExternalStore } from 'react'
import { Container } from '@/components/Container'
import { LoadNotice } from '@/components/LoadNotice'
import { NewsImage } from '@/components/NewsCard'
import { PageShell } from '@/components/PageShell'
import { getNewsItem } from '@/data/api'
import type { NewsItem } from '@/data'
import { useI18n } from '@/i18n/useI18n'
import { formatDateRange } from '@/lib/activity'
import { ROUTE } from '@/lib/routes'
import { buttonPrimary, card, cx, eyebrow, meta, subheading } from '@/lib/ui'

const subscribeNever = () => () => {}

/**
 * Slug berita dari URL: "/berita/{slug}" (rute situs, lewat rewrite hosting) atau "?slug=" (berkas dibuka langsung).
 * Server/prerender dan render hidrasi pertama memakai null (keadaan "memuat"); slug dibaca setelah hidrasi.
 */
function readSlug(): string | null {
  const fromPath = /\/berita\/([^/?#]+)\/?$/.exec(window.location.pathname)?.[1]
  const raw = fromPath ?? new URLSearchParams(window.location.search).get('slug')
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return ''
  }
}

type State = { status: 'loading' } | { status: 'ready'; item: NewsItem | null }

/** /berita/{slug}: detail satu berita. Isi dirender sebagai teks (baris kosong = paragraf), tidak pernah sebagai HTML. */
export function BeritaDetailPage() {
  const { t } = useI18n()
  const c = t.beritaDetail
  const slug = useSyncExternalStore(subscribeNever, readSlug, () => null)
  const [loaded, setLoaded] = useState<{ slug: string; state: State } | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    getNewsItem(slug).then(
      (item) => {
        if (!cancelled) setLoaded({ slug, state: { status: 'ready', item } })
      },
      () => {
        if (!cancelled) setLoaded({ slug, state: { status: 'ready', item: null } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [slug])

  // slug === '' (tanpa slug / tidak valid) langsung "tidak ditemukan"; null = belum dibaca (hidrasi).
  const state: State =
    slug === '' ? { status: 'ready', item: null } : loaded && loaded.slug === slug ? loaded.state : { status: 'loading' }
  const item = state.status === 'ready' ? state.item : null

  // Judul dokumen mengikuti berita dan bahasa.
  useEffect(() => {
    if (state.status !== 'ready') return
    document.title = `${item ? item.title : c.notFound.title} · INAPR`
  }, [state.status, item, c.notFound.title])

  return (
    <PageShell page="berita-detail">
      <Container className="pt-10 pb-16 md:pt-14 md:pb-24">
        <p className="mb-6">
          <a href={ROUTE.berita} className="text-accent underline">
            <span aria-hidden="true">← </span>
            {c.back}
          </a>
        </p>

        {state.status === 'loading' ? (
          <>
            <h1 className="sr-only">{c.kicker}</h1>
            <LoadNotice status="loading" />
          </>
        ) : item ? (
          <NewsArticle item={item} />
        ) : (
          <section aria-labelledby="berita-nf" className={cx(card, 'grid max-w-2xl gap-3 p-6')}>
            <h1 id="berita-nf" className="text-[clamp(1.6rem,3vw,2.2rem)] font-light">
              {c.notFound.title}
            </h1>
            <p className="m-0">{c.notFound.body}</p>
            <p className="m-0">
              <a href={ROUTE.berita} className={cx(buttonPrimary, 'no-underline')}>
                {c.notFound.cta}
              </a>
            </p>
          </section>
        )}
      </Container>
    </PageShell>
  )
}

function NewsArticle({ item }: { item: NewsItem }) {
  const { t } = useI18n()
  const c = t.beritaDetail
  const date = formatDateRange({ date: item.date, dateEnd: '' }, t.common.locale)
  // Teks biasa: baris kosong memisahkan paragraf; baris tunggal di dalam paragraf dipertahankan (whitespace-pre-line).
  const paragraphs = item.body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)

  return (
    <article className="grid max-w-[46rem] gap-6">
      <header className="grid gap-3">
        <p className={eyebrow}>{c.kicker}</p>
        <h1 className="text-[clamp(1.8rem,3.6vw,2.8rem)] font-light tracking-[-0.02em] break-words">{item.title}</h1>
        <p className={meta}>
          <time dateTime={item.date}>{date}</time>
          {item.author && ` · ${t.beritaPage.by(item.author)}`}
        </p>
      </header>
      {item.image && <NewsImage src={item.image} />}
      {item.summary && <p className={cx(subheading, 'm-0 break-words')}>{item.summary}</p>}
      {paragraphs.length > 0 ? (
        <div className="grid gap-4">
          {paragraphs.map((block, i) => (
            <p key={i} className="m-0 break-words whitespace-pre-line">
              {block}
            </p>
          ))}
        </div>
      ) : (
        <p className="m-0 text-muted">{c.noBody}</p>
      )}
    </article>
  )
}

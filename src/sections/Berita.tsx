import { useRef } from 'react'
import { NewsCard } from '@/components/NewsCard'
import { Section, SectionHead } from '@/components/Section'
import { getNews } from '@/data/api'
import { useLazyData } from '@/hooks/useLazyData'
import { useI18n } from '@/i18n/useI18n'
import { ROUTE } from '@/lib/routes'
import { card, cx, meta, textLink } from '@/lib/ui'

const LATEST = 3

/**
 * #berita: 3 berita terbaru dari API (usulan) bila ada; kalau tidak (API belum ada, gagal, kosong), konten placeholder lama.
 * Tautan "Semua berita" selalu mengarah ke /berita.
 */
export function Berita() {
  const { t } = useI18n()
  const c = t.berita
  const rootRef = useRef<HTMLDivElement>(null)
  const state = useLazyData(getNews, rootRef)
  const latest = state.status === 'ready' ? state.data.items.slice(0, LATEST) : []
  const live = latest.length > 0

  return (
    <Section id="berita">
      <SectionHead
        id="berita"
        eyebrow={c.eyebrow}
        title={c.title}
        placeholder={!live}
        action={
          <a href={ROUTE.berita} className={textLink}>
            {c.more}
          </a>
        }
      />
      <div ref={rootRef} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {live
          ? latest.map((item) => <NewsCard key={item.slug} item={item} heading="h3" />)
          : c.items.map((item, i) => (
              <article key={i} className={cx(card, 'grid content-start gap-3')}>
                <p className={meta}>{item.date}</p>
                <h3 className="text-[1.1rem] font-medium">{item.title}</h3>
                <p className={meta}>{item.body}</p>
              </article>
            ))}
      </div>
    </Section>
  )
}

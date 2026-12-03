import { useState } from 'react'
import type { NewsItem } from '@/data'
import { useI18n } from '@/i18n/useI18n'
import { formatDateRange } from '@/lib/activity'
import { newsHref } from '@/lib/routes'
import { buttonGhost, buttonSmall, card, cx, meta } from '@/lib/ui'

/**
 * Gambar berita: hanya URL http(s) (sudah divalidasi di data/api.ts). Dekoratif (alt kosong; judul ada di dekatnya),
 * lazy, tanpa referrer, dimensi tetap 16:9 (tanpa CLS). Gagal dimuat → bingkai kosong tetap menempati ruangnya.
 */
export function NewsImage({ src, className }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div aria-hidden="true" className={cx('aspect-video w-full overflow-hidden rounded-md bg-soft', className)}>
      {!failed && (
        <img
          src={src}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  )
}

/** Kartu satu berita (daftar /berita dan home #berita). `heading` = tingkat judul sesuai konteks. */
export function NewsCard({ item, heading: Heading = 'h2' }: { item: NewsItem; heading?: 'h2' | 'h3' }) {
  const { t } = useI18n()
  const c = t.beritaPage
  const date = formatDateRange({ date: item.date, dateEnd: '' }, t.common.locale)

  return (
    <article className={cx(card, 'grid h-full content-start gap-3')}>
      {item.image && <NewsImage src={item.image} />}
      <p className={meta}>
        <time dateTime={item.date}>{date}</time>
        {item.author && ` · ${c.by(item.author)}`}
      </p>
      <Heading className="text-[1.1rem] leading-snug font-medium break-words">
        <a href={newsHref(item.slug)} className="text-ink no-underline hover:text-accent hover:underline">
          {item.title}
        </a>
      </Heading>
      {item.summary && <p className="m-0 text-[0.95rem] break-words">{item.summary}</p>}
      <p className="m-0 mt-auto pt-1">
        <a href={newsHref(item.slug)} className={cx(buttonGhost, buttonSmall)}>
          {c.read}
          <span className="sr-only">: {item.title}</span>
        </a>
      </p>
    </article>
  )
}

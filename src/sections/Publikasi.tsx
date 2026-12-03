import { useRef } from 'react'
import { PendingLink } from '@/components/PendingLink'
import { PublicationRow } from '@/components/PublicationList'
import { Section, SectionHead } from '@/components/Section'
import { Tag } from '@/components/Tag'
import { getPublications } from '@/data/api'
import { useLazyData } from '@/hooks/useLazyData'
import { useI18n } from '@/i18n/useI18n'
import { ROUTE } from '@/lib/routes'
import { meta, textLink } from '@/lib/ui'

const LATEST = 3

/**
 * #publikasi: 3 publikasi terbaru dari API (usulan) bila ada; kalau tidak, konten placeholder lama.
 * Tautan "Semua publikasi" selalu mengarah ke /publikasi.
 */
export function Publikasi() {
  const { t } = useI18n()
  const c = t.publikasi
  const rootRef = useRef<HTMLUListElement>(null)
  const state = useLazyData(getPublications, rootRef)
  const latest = state.status === 'ready' ? state.data.items.slice(0, LATEST) : []
  const live = latest.length > 0

  return (
    <Section id="publikasi">
      <SectionHead
        id="publikasi"
        eyebrow={c.eyebrow}
        title={c.title}
        placeholder={!live}
        action={
          <a href={ROUTE.publikasi} className={textLink}>
            {c.more}
          </a>
        }
      />
      <ul ref={rootRef} className="m-0 list-none border-t border-line p-0">
        {live
          ? latest.map((item) => (
              <li key={item.id} className="border-b border-line">
                <PublicationRow item={item} heading="h3" />
              </li>
            ))
          : c.items.map((item, i) => (
              <li
                key={i}
                className="grid items-baseline gap-x-5 gap-y-1 border-b border-line py-4 md:grid-cols-[5rem_minmax(0,1fr)_auto]"
              >
                <span className="font-heading text-2xl font-light text-muted">{item.year}</span>
                <div>
                  <h3 className="mb-1 text-[1.1rem] font-medium">{item.title}</h3>
                  <p className={meta}>
                    {item.authors} · <Tag>{item.tag}</Tag>
                  </p>
                </div>
                <PendingLink
                  label={`${c.read} →`}
                  className="justify-self-start font-heading text-[0.85rem] font-medium whitespace-nowrap text-accent"
                />
              </li>
            ))}
      </ul>
    </Section>
  )
}

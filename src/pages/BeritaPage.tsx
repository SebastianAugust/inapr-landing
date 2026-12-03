import { Container } from '@/components/Container'
import { NewsList } from '@/components/NewsList'
import { PageHeader } from '@/components/PageHeader'
import { PageShell } from '@/components/PageShell'
import { useI18n } from '@/i18n/useI18n'

/** /berita: semua berita (pencarian + paginasi). Data dari API usulan; tanpa API → "Belum ada berita". */
export function BeritaPage() {
  const { t } = useI18n()
  const c = t.beritaPage

  return (
    <PageShell page="berita">
      <PageHeader eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <Container className="pb-16 md:pb-24">
        <NewsList />
      </Container>
    </PageShell>
  )
}

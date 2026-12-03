import { Container } from '@/components/Container'
import { PageHeader } from '@/components/PageHeader'
import { PageShell } from '@/components/PageShell'
import { PublicationList } from '@/components/PublicationList'
import { useI18n } from '@/i18n/useI18n'

/** /publikasi: semua publikasi (pencarian, filter jenis dan tahun, paginasi). Tanpa API → "Belum ada publikasi". */
export function PublikasiPage() {
  const { t } = useI18n()
  const c = t.publikasiPage

  return (
    <PageShell page="publikasi">
      <PageHeader eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <Container className="pb-16 md:pb-24">
        <PublicationList />
      </Container>
    </PageShell>
  )
}
